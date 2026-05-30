// Vercel Serverless Function: api/analyze.js
// Proxies bill parsing requests to the Gemini API securely without exposing the API key to the client.
const https = require('https');

function callGeminiApi(apiKey, requestBody) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(requestBody);
    
    const options = {
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };
    
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: data
        });
      });
    });
    
    req.on('error', (err) => {
      reject(err);
    });
    
    req.write(payload);
    req.end();
  });
}

function parseExtractedJson(text) {
  let cleanText = text.trim();
  // Strip markdown code block wrapper if present
  if (cleanText.startsWith("```")) {
    cleanText = cleanText.replace(/^```(?:json)?\n?/i, "");
    cleanText = cleanText.replace(/\n?```$/, "");
  }
  
  // Extract JSON object bounds if there is surrounding conversational text
  const jsonStart = cleanText.indexOf('{');
  const jsonEnd = cleanText.lastIndexOf('}');
  if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
    cleanText = cleanText.substring(jsonStart, jsonEnd + 1);
  }
  
  return JSON.parse(cleanText.trim());
}

module.exports = async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'Server configuration error: GEMINI_API_KEY environment variable is not configured.'
    });
  }

  try {
    const { mimeType, base64Data } = req.body;
    
    if (!mimeType || !base64Data) {
      return res.status(400).json({ error: 'Invalid request: missing mimeType or base64Data' });
    }

    const requestBody = {
      contents: [{
        parts: [
          {
            text: "You are an expert utility bill parser. Analyze this electricity bill image and extract:\n" + 
                  "1. The average monthly bill or total bill amount in Pakistani Rupees (Rs.).\n" +
                  "2. The electricity rate or tariff per kWh in Rupees (Rs.) (usually a number like 35, 42, 50, etc.).\n" +
                  "3. The total kWh usage for the billing cycle (usually 30 days).\n" +
                  "Return the parsed numbers in a strict JSON format with exactly these keys:\n" +
                  "\"averageMonthlyBill\": (number, amount in Rs),\n" +
                  "\"currentTariffRate\": (number, rate per kWh),\n" +
                  "\"totalKwh\": (number, kWh consumed).\n" +
                  "Ensure the response contains ONLY the valid JSON block and NO other formatting, comments or markdown wrapper."
          },
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          }
        ]
      }],
      generationConfig: {
        responseMimeType: "application/json"
      }
    };

    const result = await callGeminiApi(apiKey, requestBody);

    if (result.statusCode !== 200) {
      return res.status(result.statusCode).json({ error: `Scanner service failed with status ${result.statusCode}: ${result.body}` });
    }

    const data = JSON.parse(result.body);
    const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!textResponse) {
      return res.status(500).json({ error: 'Scanner returned an empty response.' });
    }

    const parsedJson = parseExtractedJson(textResponse);
    return res.status(200).json(parsedJson);

  } catch (error) {
    console.error('Serverless Function Error:', error);
    return res.status(500).json({ error: `Internal Server Error: ${error.message}` });
  }
};
