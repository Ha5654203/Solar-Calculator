/**
 * Helios - Solar Calculator Logic & Gemini Integration
 */

// Global State
const state = {
  monthlyBill: 0,           // Rs.
  tariffRate: 0,            // Rs./kWh
  sunHours: 0,              // hours/day
  batteryCapacity: 0,       // kWh
  solarCostPerWatt: 180.00, // Rs.
  paymentMethod: 'cash',    // 'cash' or 'loan'
  
  // Calculated outputs
  systemSizeKw: 0,
  panelCount: 0,
  annualSavings: 0,
  paybackYears: 0,
  irr: 0,
  npv: 0,
  co2Offset: 0,
  treesPlanted: 0,
  
  // Charts
  chart: null,
  activeChartTab: 'savings', // 'savings' or 'bills'
  projections: [], // 25-year financial projections
  
  // Gemini API
  apiKey: '',

  // Custom Sizer Appliances
  customAppliances: [
    { id: 1, name: 'Ceiling Fans', qty: 4, watts: 80, hours: 12 },
    { id: 2, name: 'LED Lights', qty: 8, watts: 15, hours: 6 },
    { id: 3, name: 'Refrigerator', qty: 1, watts: 250, hours: 24 },
    { id: 4, name: 'Inverter AC (1.5T)', qty: 1, watts: 1500, hours: 8 },
    { id: 5, name: 'LED TV', qty: 1, watts: 120, hours: 5 },
    { id: 6, name: 'Water Pump (1 HP)', qty: 1, watts: 750, hours: 1.5 }
  ]
};

// DOM Elements
const els = {
  // Inputs
  monthlyBillInput: document.getElementById('input-monthly-bill'),
  tariffRateInput: document.getElementById('input-tariff-rate'),
  sunHoursInput: document.getElementById('input-sun-hours'),
  batteryCapacityInput: document.getElementById('input-battery-capacity'),
  solarCostInput: document.getElementById('input-solar-cost'),
  btnPayCash: document.getElementById('btn-pay-cash'),
  btnPayLoan: document.getElementById('btn-pay-loan'),
  btnResetInputs: document.getElementById('btn-reset-inputs'),
  btnPrintProposal: document.getElementById('btn-print-proposal'),
  
  // Values Display
  valMonthlyBill: document.getElementById('val-monthly-bill'),
  valTariffRate: document.getElementById('val-tariff-rate'),
  valSunHours: document.getElementById('val-sun-hours'),
  valBatteryCapacity: document.getElementById('val-battery-capacity'),
  valSolarCost: document.getElementById('val-solar-cost'),
  
  // Metrics Output
  metricSystemSize: document.getElementById('metric-system-size'),
  metricPanelCount: document.getElementById('metric-panel-count'),
  metricAnnualSavings: document.getElementById('metric-annual-savings'),
  metricBillOffset: document.getElementById('metric-bill-offset'),
  metricPaybackPeriod: document.getElementById('metric-payback-period'),
  metricIrrValue: document.getElementById('metric-irr-value'),
  metricCo2Offset: document.getElementById('metric-co2-offset'),
  metricTreesPlanted: document.getElementById('metric-trees-planted'),
  
  // Inverter Recommendation
  badgeInverterType: document.getElementById('badge-inverter-type'),
  recInverterTitle: document.getElementById('recommendation-inverter-title'),
  recInverterText: document.getElementById('recommendation-inverter-text'),
  valInverterRating: document.getElementById('val-inverter-rating'),
  
  // Dropzone / Scanning UI
  billDropzone: document.getElementById('bill-dropzone'),
  billFileInput: document.getElementById('bill-file-input'),
  dropzoneIdle: document.getElementById('dropzone-idle'),
  dropzoneScanning: document.getElementById('dropzone-scanning'),
  dropzoneSuccess: document.getElementById('dropzone-success'),
  billImagePreview: document.getElementById('bill-image-preview'),
  scanProgress: document.getElementById('scan-progress'),
  scanningStatus: document.querySelector('.scanning-status'),
  btnResetScan: document.getElementById('btn-reset-scan'),
  verifyMonthlyBillInput: document.getElementById('verify-monthly-bill'),
  verifyTariffRateInput: document.getElementById('verify-tariff-rate'),
  btnConfirmApply: document.getElementById('btn-confirm-apply'),
  
  // Table
  projectionTbody: document.getElementById('projection-tbody'),

  // Custom Load Profiler Elements
  profilerTbody: document.getElementById('profiler-tbody'),
  btnAddAppliance: document.getElementById('btn-add-appliance'),
  btnApplyLoadBill: document.getElementById('btn-apply-load-bill'),
  profName: document.getElementById('prof-name'),
  profQty: document.getElementById('prof-qty'),
  profWatts: document.getElementById('prof-watts'),
  profHours: document.getElementById('prof-hours'),
  profValPeak: document.getElementById('prof-val-peak'),
  profValDaily: document.getElementById('prof-val-daily'),
  profValMonthly: document.getElementById('prof-val-monthly'),
  badgeProfilerTotal: document.getElementById('badge-profiler-total'),
  combinedDemandVal: document.getElementById('combined-demand-val'),
  billDemandVal: document.getElementById('bill-demand-val'),
  profilerDemandVal: document.getElementById('profiler-demand-val'),
  
  // Settings Modal
  settingsModal: document.getElementById('settings-modal'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  btnCloseModal: document.getElementById('btn-close-modal'),
  inputApiKey: document.getElementById('input-api-key'),
  btnToggleKeyVisibility: document.getElementById('btn-toggle-key-visibility'),
  btnSaveKey: document.getElementById('btn-save-key'),
  btnClearKey: document.getElementById('btn-clear-key'),
  apiKeyStatusMsg: document.getElementById('api-key-status-msg')
};

// Initialize Application
window.addEventListener('DOMContentLoaded', () => {
  loadSavedApiKey();
  loadStateFromLocalStorage();
  syncStateWithInputs();
  initEventListeners();
  initTabRouter(); // Initialize SaaS Tab Router
  renderCustomAppliances(); // Also triggers calculateSolarROI + renderChart via updateCalculationsAndCharts
  
  // Show scanner badge if deployed online
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    const premiumBadge = document.getElementById('premium-api-badge');
    if (premiumBadge) {
      premiumBadge.classList.remove('hidden');
    }
  }
});

// Tab Switching Router
function initTabRouter() {
  const tabs = ['dashboard', 'profiler', 'scanner', 'financials'];
  const storedTab = localStorage.getItem('helios_active_tab');
  const activeTab = tabs.includes(storedTab) ? storedTab : 'scanner';
  
  switchTab(activeTab);
  
  // Sidebar tab click listeners
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      switchTab(tabId);
    });
  });
  
  // Mobile bottom nav click listeners
  document.querySelectorAll('.mobile-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      switchTab(tabId);
    });
  });
}

function switchTab(tabId) {
  // Update state and save
  state.activeTab = tabId;
  localStorage.setItem('helios_active_tab', tabId);
  
  // Update page header title
  const pageTitles = {
    dashboard: 'ROI Calculator',
    profiler: 'Appliance Load Profiler',
    scanner: 'Bill Scanner',
    financials: 'Financial Projections'
  };
  const titleEl = document.getElementById('current-page-title');
  if (titleEl && pageTitles[tabId]) {
    titleEl.textContent = pageTitles[tabId];
  }
  
  // Toggle tab contents
  const tabPages = {
    dashboard: 'tab-page-dashboard',
    profiler: 'tab-page-profiler',
    scanner: 'tab-page-scanner',
    financials: 'tab-page-financials'
  };
  
  Object.keys(tabPages).forEach(key => {
    const pageEl = document.getElementById(tabPages[key]);
    if (pageEl) {
      if (key === tabId) {
        pageEl.classList.remove('hidden-tab');
        pageEl.classList.add('active-tab');
      } else {
        pageEl.classList.remove('active-tab');
        pageEl.classList.add('hidden-tab');
      }
    }
  });
  
  // Update active state in sidebar nav items
  document.querySelectorAll('.nav-item').forEach(btn => {
    const btnTab = btn.getAttribute('data-tab');
    if (btnTab === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
  
  // Update active state in mobile bottom nav items
  document.querySelectorAll('.mobile-nav-item').forEach(btn => {
    const btnTab = btn.getAttribute('data-tab');
    if (btnTab === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
  
  // Re-render chart if switching to financials to fix sizing issues
  if (tabId === 'financials') {
    setTimeout(() => {
      renderChart();
    }, 50); // Small timeout to ensure container is fully displayed
  }
}

// Load API key from local storage or config file
function loadSavedApiKey() {
  if (window.SOLAR_CALC_CONFIG && window.SOLAR_CALC_CONFIG.GEMINI_API_KEY) {
    state.apiKey = window.SOLAR_CALC_CONFIG.GEMINI_API_KEY;
    els.inputApiKey.value = state.apiKey;
    localStorage.setItem('gemini_api_key', state.apiKey);
  } else {
    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) {
      state.apiKey = storedKey;
      els.inputApiKey.value = storedKey;
    }
  }
}

// Save inputs state to local storage
function saveStateToLocalStorage() {
  const data = {
    monthlyBill: state.monthlyBill,
    tariffRate: state.tariffRate,
    sunHours: state.sunHours,
    batteryCapacity: state.batteryCapacity,
    solarCostPerWatt: state.solarCostPerWatt,
    paymentMethod: state.paymentMethod,
    customAppliances: state.customAppliances
  };
  localStorage.setItem('helios_solar_state', JSON.stringify(data));
}

// Load inputs state from local storage
function loadStateFromLocalStorage() {
  const dataStr = localStorage.getItem('helios_solar_state');
  if (dataStr) {
    try {
      const data = JSON.parse(dataStr);
      state.monthlyBill = data.monthlyBill ?? 0;
      state.tariffRate = data.tariffRate ?? 0;
      state.sunHours = data.sunHours ?? 0;
      state.batteryCapacity = data.batteryCapacity ?? 0;
      state.solarCostPerWatt = data.solarCostPerWatt ?? 180.00;
      state.paymentMethod = data.paymentMethod ?? 'cash';
      state.customAppliances = data.customAppliances ?? state.customAppliances;
    } catch (e) {
      console.warn("Failed to parse saved state from local storage:", e);
    }
  }
}

// Sync the DOM inputs to match global state
function syncStateWithInputs() {
  if (els.monthlyBillInput) els.monthlyBillInput.value = state.monthlyBill;
  if (els.tariffRateInput) els.tariffRateInput.value = state.tariffRate;
  if (els.sunHoursInput) els.sunHoursInput.value = state.sunHours;
  if (els.batteryCapacityInput) els.batteryCapacityInput.value = state.batteryCapacity;
  if (els.solarCostInput) els.solarCostInput.value = state.solarCostPerWatt;
  
  if (els.valMonthlyBill) els.valMonthlyBill.textContent = `Rs. ${state.monthlyBill.toLocaleString()}`;
  if (els.valTariffRate) els.valTariffRate.textContent = `Rs. ${state.tariffRate.toFixed(2)}`;
  if (els.valSunHours) els.valSunHours.textContent = `${state.sunHours.toFixed(1)} hrs`;
  if (els.valBatteryCapacity) els.valBatteryCapacity.textContent = `${state.batteryCapacity} kWh`;
  if (els.valSolarCost) els.valSolarCost.textContent = `Rs. ${state.solarCostPerWatt.toFixed(2)}`;
  
  if (state.paymentMethod === 'cash') {
    els.btnPayCash.classList.add('active');
    els.btnPayLoan.classList.remove('active');
  } else {
    els.btnPayLoan.classList.add('active');
    els.btnPayCash.classList.remove('active');
  }
}

// Setup Interaction Listeners
function initEventListeners() {
  // Slider Inputs
  els.monthlyBillInput.addEventListener('input', (e) => {
    state.monthlyBill = parseFloat(e.target.value);
    els.valMonthlyBill.textContent = `Rs. ${state.monthlyBill.toLocaleString()}`;
    
    // Nudge sunHours to 4.5 if it is 0 and we have a monthly bill & tariff
    if (state.monthlyBill > 0 && state.tariffRate > 0 && state.sunHours === 0) {
      state.sunHours = 4.5;
      els.sunHoursInput.value = 4.5;
      els.valSunHours.textContent = `4.5 hrs`;
    }
    
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });
  
  els.tariffRateInput.addEventListener('input', (e) => {
    state.tariffRate = parseFloat(e.target.value);
    els.valTariffRate.textContent = `Rs. ${state.tariffRate.toFixed(2)}`;
    
    // Nudge sunHours to 4.5 if it is 0 and we have a monthly bill & tariff
    if (state.monthlyBill > 0 && state.tariffRate > 0 && state.sunHours === 0) {
      state.sunHours = 4.5;
      els.sunHoursInput.value = 4.5;
      els.valSunHours.textContent = `4.5 hrs`;
    }
    
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });

  els.sunHoursInput.addEventListener('input', (e) => {
    state.sunHours = parseFloat(e.target.value);
    els.valSunHours.textContent = `${state.sunHours.toFixed(1)} hrs`;
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });

  els.batteryCapacityInput.addEventListener('input', (e) => {
    state.batteryCapacity = parseFloat(e.target.value);
    els.valBatteryCapacity.textContent = `${state.batteryCapacity} kWh`;
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });

  els.solarCostInput.addEventListener('input', (e) => {
    state.solarCostPerWatt = parseFloat(e.target.value);
    els.valSolarCost.textContent = `Rs. ${state.solarCostPerWatt.toFixed(2)}`;
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });
  
  // Financing Buttons
  els.btnPayCash.addEventListener('click', () => {
    state.paymentMethod = 'cash';
    els.btnPayCash.classList.add('active');
    els.btnPayLoan.classList.remove('active');
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });
  
  els.btnPayLoan.addEventListener('click', () => {
    state.paymentMethod = 'loan';
    els.btnPayLoan.classList.add('active');
    els.btnPayCash.classList.remove('active');
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });
  
  // Reset Button
  els.btnResetInputs.addEventListener('click', () => {
    state.monthlyBill = 0;
    state.tariffRate = 0;
    state.sunHours = 0;
    state.batteryCapacity = 0;
    state.solarCostPerWatt = 180.00;
    state.paymentMethod = 'cash';
    
    syncStateWithInputs();
    saveStateToLocalStorage();
    updateCalculationsAndCharts();
  });

  // Download Proposal (Print) Button
  if (els.btnPrintProposal) {
    els.btnPrintProposal.addEventListener('click', () => {
      const printDate = document.getElementById('print-date');
      if (printDate) {
        printDate.textContent = new Date().toLocaleDateString('en-US', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
      }
      window.print();
    });
  }

  // Settings Modal Toggle
  els.btnOpenSettings.addEventListener('click', () => {
    els.settingsModal.classList.remove('hidden');
    els.apiKeyStatusMsg.innerHTML = '';
  });
  
  els.btnCloseModal.addEventListener('click', () => {
    els.settingsModal.classList.add('hidden');
  });
  
  els.settingsModal.addEventListener('click', (e) => {
    if (e.target === els.settingsModal) {
      els.settingsModal.classList.add('hidden');
    }
  });
  
  // Password Visibility Toggle
  els.btnToggleKeyVisibility.addEventListener('click', () => {
    if (els.inputApiKey.type === 'password') {
      els.inputApiKey.type = 'text';
      els.btnToggleKeyVisibility.textContent = 'Hide';
    } else {
      els.inputApiKey.type = 'password';
      els.btnToggleKeyVisibility.textContent = 'Show';
    }
  });
  
  // API Key Saving / Clearing
  els.btnSaveKey.addEventListener('click', () => {
    const key = els.inputApiKey.value.trim();
    if (key) {
      state.apiKey = key;
      localStorage.setItem('gemini_api_key', key);
      showApiKeyStatus('Key saved successfully!', 'success');
      setTimeout(() => els.settingsModal.classList.add('hidden'), 800);
    } else {
      showApiKeyStatus('Please enter a valid key.', 'error');
    }
  });
  
  els.btnClearKey.addEventListener('click', () => {
    state.apiKey = '';
    els.inputApiKey.value = '';
    localStorage.removeItem('gemini_api_key');
    if (window.SOLAR_CALC_CONFIG) {
      window.SOLAR_CALC_CONFIG.GEMINI_API_KEY = '';
    }
    showApiKeyStatus('Key cleared.', 'success');
  });

  // Dropzone File Upload Events
  const dropzone = els.billDropzone;
  
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
  });
  
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, () => dropzone.classList.add('dragover'), false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, () => dropzone.classList.remove('dragover'), false);
  });
  
  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleUploadedFiles(files);
  });
  
  els.billFileInput.addEventListener('change', (e) => {
    handleUploadedFiles(e.target.files);
  });
  
  els.btnResetScan.addEventListener('click', (e) => {
    e.stopPropagation();
    resetScanUI();
  });

  // Confirm & Apply Button for Scanner Verification (Two-Time Confirmation)
  if (els.btnConfirmApply) {
    els.btnConfirmApply.addEventListener('click', (e) => {
      e.stopPropagation();
      
      let billVal = parseFloat(els.verifyMonthlyBillInput.value);
      let tariffVal = parseFloat(els.verifyTariffRateInput.value);
      
      if (isNaN(billVal) || billVal < 0) billVal = 0;
      if (isNaN(tariffVal) || tariffVal < 0) tariffVal = 0;
      
      const targetBill = Math.round(billVal);
      const targetTariff = Math.round(tariffVal * 100) / 100;
      
      const confirmMessage = `Apply Scanned Billing Details?\n\n` +
                             `Please confirm if you want to update the solar dashboard with these values:\n` +
                             `  - Avg. Monthly Bill: Rs. ${targetBill.toLocaleString()}\n` +
                             `  - Electricity Tariff: Rs. ${targetTariff.toFixed(2)}/kWh\n\n` +
                             `Click OK to proceed with real-time ROI calculations.`;
                             
      if (!confirm(confirmMessage)) {
        return;
      }
      
      state.monthlyBill = targetBill;
      state.tariffRate = targetTariff;
      
      // Update DOM values
      els.monthlyBillInput.value = state.monthlyBill;
      els.valMonthlyBill.textContent = `Rs. ${state.monthlyBill.toLocaleString()}`;
      els.tariffRateInput.value = state.tariffRate;
      els.valTariffRate.textContent = `Rs. ${state.tariffRate.toFixed(2)}`;

      // Nudge sunHours to 4.5 if it is 0, so calculations trigger
      if (state.sunHours === 0) {
        state.sunHours = 4.5;
        els.sunHoursInput.value = 4.5;
        els.valSunHours.textContent = `4.5 hrs`;
      }
      
      // Visual feedback inside dropzone success card
      const successTitle = els.dropzoneSuccess.querySelector('.success-text');
      const successDesc = els.dropzoneSuccess.querySelector('.success-details');
      const verifyFields = els.dropzoneSuccess.querySelector('.verification-fields');
      const applyBtn = document.getElementById('btn-confirm-apply');
      const checkIcon = els.dropzoneSuccess.querySelector('.success-icon-container i');
      
      if (successTitle) successTitle.textContent = "Bill Applied Successfully!";
      if (successDesc) {
        successDesc.innerHTML = `Applied <strong>Rs. ${state.monthlyBill.toLocaleString()}</strong> at <strong>Rs. ${state.tariffRate.toFixed(2)}/kWh</strong> in real-time!`;
      }
      if (verifyFields) verifyFields.style.display = 'none';
      if (applyBtn) applyBtn.style.display = 'none';
      if (checkIcon) {
        checkIcon.setAttribute('data-lucide', 'check-circle');
        checkIcon.parentElement.style.color = 'var(--color-green)';
        if (window.lucide) {
          window.lucide.createIcons();
        }
      }
      
      saveStateToLocalStorage();
      updateCalculationsAndCharts();
      switchTab('profiler');
    });
  }
  
  // Sample Bill Buttons
  document.querySelectorAll('.sample-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const type = btn.getAttribute('data-type');
      loadSampleBill(type);
    });
  });
  
  // Chart Tabs
  document.querySelectorAll('.chart-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeChartTab = tab.getAttribute('data-chart');
      renderChart();
    });
  });
  // Custom Load Profiler Event Listeners
  if (els.btnAddAppliance) {
    els.btnAddAppliance.addEventListener('click', () => {
      const name = els.profName.value.trim();
      const qty = parseInt(els.profQty.value);
      const watts = parseInt(els.profWatts.value);
      const hours = parseFloat(els.profHours.value);
      
      if (!name) {
        alert("Please enter an appliance name.");
        return;
      }
      if (isNaN(qty) || qty < 1) {
        alert("Quantity must be at least 1.");
        return;
      }
      if (isNaN(watts) || watts < 1) {
        alert("Watts must be at least 1.");
        return;
      }
      if (isNaN(hours) || hours < 0.1 || hours > 24) {
        alert("Hours must be between 0.1 and 24.");
        return;
      }
      
      const newId = state.customAppliances.length > 0 
        ? Math.max(...state.customAppliances.map(a => a.id)) + 1 
        : 1;
        
      state.customAppliances.push({ id: newId, name, qty, watts, hours });
      saveStateToLocalStorage();
      renderCustomAppliances();
      
      // Clear inputs (except qty/watts/hours which reset to defaults)
      els.profName.value = '';
      els.profQty.value = '1';
      els.profWatts.value = '150';
      els.profHours.value = '6';
    });
  }

  if (els.btnApplyLoadBill) {
    els.btnApplyLoadBill.addEventListener('click', () => {
      let dailyEnergyKwh = 0;
      state.customAppliances.forEach(app => {
        dailyEnergyKwh += (app.qty * app.watts * app.hours) / 1000;
      });
      
      if (dailyEnergyKwh === 0) {
        alert("Your load profiler is empty! Please add some appliances first.");
        return;
      }
      
      const rate = state.tariffRate > 0 ? state.tariffRate : 42.00;
      const estimatedBill = Math.round(dailyEnergyKwh * 30 * rate);
      
      const confirmMsg = `Apply Sized Load Estimates to Calculator?\n\n` +
                         `Based on your load profiler:\n` +
                         `  - Daily Energy: ${dailyEnergyKwh.toFixed(2)} kWh/day\n` +
                         `  - Monthly Energy: ${(dailyEnergyKwh * 30).toFixed(0)} kWh/month\n` +
                         `  - Estimated Monthly Bill: Rs. ${estimatedBill.toLocaleString()}\n` +
                         `  - Sizing Tariff Rate: Rs. ${rate.toFixed(2)}/kWh\n\n` +
                         `Click OK to update your parameter inputs and run calculations in real-time.`;
                         
      if (!confirm(confirmMsg)) {
        return;
      }
      
      state.monthlyBill = Math.min(150000, estimatedBill);
      els.monthlyBillInput.value = state.monthlyBill;
      els.valMonthlyBill.textContent = `Rs. ${state.monthlyBill.toLocaleString()}`;
      
      if (state.tariffRate === 0) {
        state.tariffRate = 42;
        els.tariffRateInput.value = 42;
        els.valTariffRate.textContent = `Rs. 42.00`;
      }
      
      if (state.sunHours === 0) {
        state.sunHours = 4.5;
        els.sunHoursInput.value = 4.5;
        els.valSunHours.textContent = `4.5 hrs`;
      }
      
      saveStateToLocalStorage();
      updateCalculationsAndCharts();
      switchTab('dashboard');
    });
  }
}

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

function showApiKeyStatus(message, type) {
  let statusHtml = '';
  if (type === 'success') {
    statusHtml = `<span class="status-success"><i data-lucide="check" style="width:14px;height:14px;vertical-align:middle;display:inline-block;"></i> ${message}</span>`;
  } else if (type === 'error') {
    statusHtml = `<span class="status-error"><i data-lucide="alert-circle" style="width:14px;height:14px;vertical-align:middle;display:inline-block;"></i> ${message}</span>`;
  }
  els.apiKeyStatusMsg.innerHTML = statusHtml;
  if (window.lucide) {
    window.lucide.createIcons({ attrs: { class: 'inline-icon' } });
  }
}

// Logic: Solar ROI Calculations
function calculateSolarROI() {
  const activeTariff = state.tariffRate > 0 ? state.tariffRate : 42.00;
  
  // Calculate Custom Appliance Daily and Monthly kWh from Profiler
  let dailyKwhFromProfiler = 0;
  state.customAppliances.forEach(app => {
    dailyKwhFromProfiler += (app.qty * app.watts * app.hours) / 1000;
  });
  const monthlyKwhFromProfiler = dailyKwhFromProfiler * 30;
  const monthlyKwhFromBill = state.tariffRate > 0 ? (state.monthlyBill / state.tariffRate) : 0;
  const totalMonthlyKwh = monthlyKwhFromBill + monthlyKwhFromProfiler;
  const combinedMonthlyBill = totalMonthlyKwh * activeTariff;

  if (totalMonthlyKwh === 0 || state.sunHours === 0) {
    state.systemSizeKw = 0;
    state.panelCount = 0;
    state.annualSavings = 0;
    state.paybackYears = 0;
    state.npv = 0;
    state.irr = 0;
    state.co2Offset = 0;
    state.treesPlanted = 0;
    
    els.metricSystemSize.innerHTML = `0.0 <span class="unit">kW</span>`;
    els.metricPanelCount.textContent = `0 panels required (~0 sq ft)`;
    els.metricAnnualSavings.textContent = `Rs. 0`;
    els.metricBillOffset.textContent = `Offsets 0% of electricity costs`;
    els.metricPaybackPeriod.innerHTML = `0.0 <span class="unit">years</span>`;
    els.metricIrrValue.textContent = `0.0% Internal Return (IRR)`;
    els.metricCo2Offset.innerHTML = `0.0 <span class="unit">tons CO2/yr</span>`;
    els.metricTreesPlanted.textContent = `Equivalent to ~0 trees/yr`;
    
    if (els.combinedDemandVal) els.combinedDemandVal.textContent = `0 kWh/mo`;
    if (els.billDemandVal) els.billDemandVal.textContent = `0 kWh bill`;
    if (els.profilerDemandVal) els.profilerDemandVal.textContent = `0 kWh load`;
    
    updateInverterRecommendation(0, 0);
    
    const emptyProjections = [];
    for (let year = 0; year <= 25; year++) {
      emptyProjections.push({
        year: year,
        billWithoutSolar: 0,
        solarSystemCost: 0,
        billWithSolar: 0,
        annualSavings: 0,
        netCashFlow: 0,
        cumulativeCashFlow: 0
      });
    }
    state.projections = emptyProjections;
    
    renderProjectionTable(emptyProjections);
    updateApplianceMatcher(0);
    return;
  }

  // 1. Calculate Monthly kWh consumption (Combined Bill + Custom Profiler Load)
  const dailyKwh = totalMonthlyKwh / 30;
  
  // Update Combined Demand UI Banner
  if (els.combinedDemandVal) els.combinedDemandVal.textContent = `${Math.round(totalMonthlyKwh).toLocaleString()} kWh/mo`;
  if (els.billDemandVal) els.billDemandVal.textContent = `${Math.round(monthlyKwhFromBill).toLocaleString()} kWh bill`;
  if (els.profilerDemandVal) els.profilerDemandVal.textContent = `${Math.round(monthlyKwhFromProfiler).toLocaleString()} kWh load`;

  // 2. Recommend Solar System Size (offset 95% generation target at 80% efficiency)
  const targetDailyGeneration = dailyKwh * 0.95;
  const solarSizeRequired = targetDailyGeneration / (state.sunHours * 0.8);
  state.systemSizeKw = Math.max(1.5, Math.min(30, Math.round(solarSizeRequired * 10) / 10));
  
  // 3. Recommended Panel Count (400W panels)
  const panelWattage = 0.4;
  state.panelCount = Math.ceil(state.systemSizeKw / panelWattage);
  state.systemSizeKw = Math.round((state.panelCount * panelWattage) * 10) / 10;
  
  // 4. Calculate actual annual generation (kWh)
  const annualSolarGenKwh = state.systemSizeKw * state.sunHours * 365 * 0.8;
  const annualUsageKwh = totalMonthlyKwh * 12;
  
  // 5. Battery Self-Consumption Adjustments
  const exportTariff = Math.max(10, activeTariff * 0.4);
  const dailySolarGenKwh = annualSolarGenKwh / 365;
  const batteryRatio = state.batteryCapacity > 0 ? (state.batteryCapacity / dailyKwh) : 0;
  const selfConsumptionRate = state.batteryCapacity > 0 
    ? Math.min(0.95, 0.30 + (batteryRatio * 0.65)) 
    : 0.30;
  
  // 6. Annual bill savings
  const selfConsumedKwh = Math.min(annualSolarGenKwh, annualUsageKwh) * selfConsumptionRate;
  const exportedKwh = Math.max(0, annualSolarGenKwh - selfConsumedKwh);
  
  let potentialAnnualSavings = (selfConsumedKwh * activeTariff) + (exportedKwh * exportTariff);
  const originalAnnualBill = combinedMonthlyBill * 12;
  const maxSavingsAllowed = Math.max(0, originalAnnualBill - 6000);
  state.annualSavings = Math.min(maxSavingsAllowed, Math.round(potentialAnnualSavings));
  
  const billOffsetPercent = Math.round((state.annualSavings / originalAnnualBill) * 100);
  
  // 7. System Cost & Financing
  const solarBaseCost = state.systemSizeKw * 1000 * state.solarCostPerWatt;
  const batteryCost = state.batteryCapacity * 85000;
  const totalUpfrontCost = solarBaseCost + batteryCost;
  
  // 8. Environmental Offsets
  const annualCo2Lbs = annualSolarGenKwh * 0.85;
  state.co2Offset = Math.round((annualCo2Lbs / 2000) * 10) / 10; 
  state.treesPlanted = Math.round(annualCo2Lbs / 48);
  
  // 9. 25-Year Projection Arrays
  const projections = calculate25YearProjection(totalUpfrontCost, originalAnnualBill, exportTariff, batteryRatio);
  
  state.paybackYears = calculatePaybackPeriod(projections);
  state.npv = Math.round(calculateNPV(projections, 0.08)); 
  state.irr = calculateIRR(projections);
  
  // 10. Update UI Elements
  els.metricSystemSize.innerHTML = `${state.systemSizeKw.toFixed(1)} <span class="unit">kW</span>`;
  const panelsArea = state.panelCount * 20; 
  els.metricPanelCount.textContent = `${state.panelCount} panels required (~${panelsArea} sq ft)`;
  els.metricAnnualSavings.textContent = `Rs. ${state.annualSavings.toLocaleString()}`;
  els.metricBillOffset.textContent = `Offsets ~${billOffsetPercent}% of electricity costs`;
  
  if (state.paybackYears === Infinity || isNaN(state.paybackYears) || state.paybackYears > 25) {
    els.metricPaybackPeriod.innerHTML = `25+ <span class="unit">years</span>`;
  } else {
    els.metricPaybackPeriod.innerHTML = `${state.paybackYears.toFixed(1)} <span class="unit">years</span>`;
  }
  els.metricIrrValue.textContent = `${state.irr > 0 ? state.irr.toFixed(1) + '%' : 'N/A'} Internal Return (IRR)`;
  els.metricCo2Offset.innerHTML = `${state.co2Offset.toFixed(1)} <span class="unit">tons CO2/yr</span>`;
  els.metricTreesPlanted.textContent = `Equivalent to ~${state.treesPlanted.toLocaleString()} trees/yr`;
  
  updateInverterRecommendation(state.systemSizeKw, state.batteryCapacity);
  renderProjectionTable(projections);
  updateApplianceMatcher(state.systemSizeKw);
  state.projections = projections;
}

// Generates cumulative and annual details for 25 years
function calculate25YearProjection(totalUpfrontCost, originalAnnualBill, exportTariff, batteryRatio) {
  const projections = [];
  const elecInflation = 0.06;      
  const panelDegradation = 0.005;  
  
  const downPayment = totalUpfrontCost * 0.15;
  const loanAmount = totalUpfrontCost - downPayment;
  const interestRate = 0.13;
  const loanTermYears = 15;
  
  const monthlyInterest = interestRate / 12;
  const totalMonths = loanTermYears * 12;
  let annualLoanPayment = 0;
  if (state.paymentMethod === 'loan' && loanAmount > 0) {
    const monthlyPayment = loanAmount * (monthlyInterest * Math.pow(1 + monthlyInterest, totalMonths)) / (Math.pow(1 + monthlyInterest, totalMonths) - 1);
    annualLoanPayment = monthlyPayment * 12;
  }
  
  let initialCashFlow = state.paymentMethod === 'cash' ? -totalUpfrontCost : -downPayment;
  projections.push({
    year: 0,
    billWithoutSolar: 0,
    solarSystemCost: state.paymentMethod === 'cash' ? totalUpfrontCost : downPayment,
    billWithSolar: 0,
    annualSavings: 0,
    netCashFlow: initialCashFlow,
    cumulativeCashFlow: initialCashFlow
  });
  
  let cumulativeCash = initialCashFlow;
  
  const activeTariff = state.tariffRate > 0 ? state.tariffRate : 42.00;
  const currentYearUsageKwh = originalAnnualBill / activeTariff;
  
  for (let year = 1; year <= 25; year++) {
    const compoundInflation = Math.pow(1 + elecInflation, year - 1);
    const compoundDegradation = Math.pow(1 - panelDegradation, year - 1);
    const billWithoutSolar = originalAnnualBill * compoundInflation;
    
    const currentYearProductionKwh = (state.systemSizeKw * state.sunHours * 365 * 0.8) * compoundDegradation;
    
    const selfConsumptionRate = state.batteryCapacity > 0 
      ? Math.min(0.95, 0.30 + (batteryRatio * 0.65)) 
      : 0.30;
    
    const currentYearTariff = activeTariff * compoundInflation;
    const currentYearExportTariff = exportTariff * compoundInflation;
    
    const selfConsumedKwh = Math.min(currentYearProductionKwh, currentYearUsageKwh) * selfConsumptionRate;
    const exportedKwh = Math.max(0, currentYearProductionKwh - selfConsumedKwh);
    
    let potentialYearSavings = (selfConsumedKwh * currentYearTariff) + (exportedKwh * currentYearExportTariff);
    const maxYearSavings = Math.max(0, billWithoutSolar - (6000 * compoundInflation)); 
    const yearSavings = Math.min(maxYearSavings, potentialYearSavings);
    
    const remainingBill = Math.max(6000 * compoundInflation, billWithoutSolar - yearSavings);
    const loanPay = (year <= loanTermYears) ? annualLoanPayment : 0;
    const netAnnualReturn = yearSavings - loanPay;
    
    cumulativeCash += netAnnualReturn;
    
    projections.push({
      year: year,
      billWithoutSolar: Math.round(billWithoutSolar),
      solarSystemCost: Math.round(loanPay),
      billWithSolar: Math.round(remainingBill),
      annualSavings: Math.round(yearSavings),
      netCashFlow: Math.round(netAnnualReturn),
      cumulativeCashFlow: Math.round(cumulativeCash)
    });
  }
  return projections;
}

// Inverter recommendation mapping logic
function updateInverterRecommendation(systemSize, batteryCapacity) {
  if (systemSize === 0) {
    if (els.badgeInverterType) els.badgeInverterType.textContent = 'None';
    const titleEl = document.getElementById('recommendation-inverter-title');
    const textEl = document.getElementById('recommendation-inverter-text');
    if (titleEl) titleEl.textContent = 'No Inverter Recommended';
    if (textEl) textEl.textContent = 'Please configure a monthly bill or upload an electricity bill to get custom inverter recommendations.';
    if (els.valInverterRating) els.valInverterRating.textContent = '0.0 kW';
    return;
  }

  let type = '';
  let title = '';
  let text = '';
  let sizeRating = '';
  
  const inverterKw = Math.max(1.5, Math.round(systemSize * 0.95 * 10) / 10);
  sizeRating = `${inverterKw.toFixed(1)} kW`;
  
  if (batteryCapacity > 0) {
    type = 'Hybrid Inverter';
    title = `HeliosSmart Hybrid Inverter (${sizeRating})`;
    text = `Recommended since you configured battery storage. A hybrid (or multi-mode) inverter integrates a battery charger, Solar PV input, and grid connections. It dynamically coordinates power to optimize self-consumption and provides backup power during blackouts.`;
  } else if (systemSize <= 4.0) {
    type = 'Microinverters';
    title = `Premium Microinverter System (400W x ${state.panelCount})`;
    text = `Recommended for smaller solar arrays. Microinverters are installed under individual panels. They optimize performance on complex rooftops with shade issues, allow easy system expansion, and feature granular panel-level energy monitoring.`;
    sizeRating = `${state.panelCount} × 400W`;
  } else {
    type = 'Smart String Inverter';
    title = `HeliosForce Single-Phase String Inverter (${sizeRating})`;
    text = `Recommended for standard mid-to-large solar arrays. String inverters are cost-effective, offer high conversion efficiency (98%+), and aggregate power from string inputs. Includes dual MPPT track ports to handle multi-angle roofs.`;
  }
  
  els.badgeInverterType.textContent = type;
  els.recInverterTitle.textContent = title;
  els.recInverterText.textContent = text;
  els.valInverterRating.textContent = sizeRating;
}

// Payback solver
function calculatePaybackPeriod(projections) {
  const year0Cost = -projections[0].cumulativeCashFlow;
  if (year0Cost <= 0) return 0; 
  
  for (let i = 1; i < projections.length; i++) {
    if (projections[i].cumulativeCashFlow >= 0) {
      const prevVal = projections[i-1].cumulativeCashFlow;
      const curVal = projections[i].cumulativeCashFlow;
      const diff = curVal - prevVal;
      const fraction = diff !== 0 ? Math.abs(prevVal) / diff : 0;
      return (i - 1) + fraction;
    }
  }
  return Infinity; 
}

// NPV calculator
function calculateNPV(projections, rate) {
  let npv = 0;
  projections.forEach(proj => {
    npv += proj.netCashFlow / Math.pow(1 + rate, proj.year);
  });
  return npv;
}

// IRR calculator
function calculateIRR(projections) {
  let hasPositive = false;
  let hasNegative = false;
  projections.forEach(p => {
    if (p.netCashFlow > 0) hasPositive = true;
    if (p.netCashFlow < 0) hasNegative = true;
  });
  
  if (!hasPositive || !hasNegative) return 0;
  
  let r0 = 0.05; 
  let r1 = 0.15; 
  let f0 = calculateNPV(projections, r0);
  let f1 = calculateNPV(projections, r1);
  
  for (let step = 0; step < 100; step++) {
    if (Math.abs(f1 - f0) < 1e-10) break;
    let r_next = r1 - f1 * (r1 - r0) / (f1 - f0);
    if (r_next < -0.9 || r_next > 2.0) {
      r_next = (r0 + r1) / 2; 
    }
    
    r0 = r1;
    f0 = f1;
    r1 = r_next;
    f1 = calculateNPV(projections, r1);
    
    if (Math.abs(f1) < 1e-4) {
      return r1 * 100; 
    }
  }
  return r1 * 100;
}

// Render Projection Table
function renderProjectionTable(projections) {
  let html = '';
  for (let i = 1; i <= 25; i++) {
    const p = projections[i];
    const isPaybackYear = state.paybackYears >= i - 1 && state.paybackYears < i;
    const rowClass = isPaybackYear ? 'row-highlight' : '';
    
    html += `
      <tr class="${rowClass}">
        <td>Year ${p.year} ${isPaybackYear ? '<span class="payback-tag">Payback</span>' : ''}</td>
        <td>Rs. ${p.billWithoutSolar.toLocaleString()}</td>
        <td>Rs. ${p.solarSystemCost > 0 ? p.solarSystemCost.toLocaleString() : '—'}</td>
        <td>Rs. ${p.billWithSolar.toLocaleString()}</td>
        <td class="text-green font-semibold">+Rs. ${p.annualSavings.toLocaleString()}</td>
        <td class="${p.cumulativeCashFlow >= 0 ? 'text-green font-semibold' : 'text-muted'}">
          Rs. ${p.cumulativeCashFlow.toLocaleString()}
        </td>
      </tr>
    `;
  }
  els.projectionTbody.innerHTML = html;
}

// Update Appliance Load Matcher widget
function updateApplianceMatcher(systemSize) {
  const container = document.getElementById('appliance-list-container');
  const badge = document.getElementById('badge-system-load');
  const kwLabel = document.getElementById('load-matcher-kw');
  
  if (!container) return;
  if (badge) badge.textContent = `Up to ${systemSize.toFixed(1)} kW Load`;
  if (kwLabel) kwLabel.textContent = `${systemSize.toFixed(1)} kW`;
  
  let acs = 0;
  if (systemSize >= 3.0 && systemSize < 5.0) acs = 1;
  else if (systemSize >= 5.0 && systemSize < 7.0) acs = 2;
  else if (systemSize >= 7.0 && systemSize < 10.0) acs = 3;
  else if (systemSize >= 10.0 && systemSize < 15.0) acs = 4;
  else if (systemSize >= 15.0) acs = Math.floor(systemSize / 2.5);
  
  let fridges = systemSize >= 1.5 ? 1 : 0;
  if (systemSize >= 7.0) fridges = 2;
  
  let pumps = systemSize >= 5.0 ? 1 : 0;
  if (systemSize >= 12.0) pumps = 2;
  
  let tvs = systemSize >= 3.0 ? 2 : (systemSize >= 1.5 ? 1 : 0);
  let fans = systemSize > 0 ? Math.max(2, Math.min(30, Math.round(systemSize * 2.5))) : 0;
  let lights = systemSize > 0 ? Math.max(5, Math.min(60, Math.round(systemSize * 5.0))) : 0;

  const appliances = [
    { name: 'Inverter AC (1.5T)', qty: acs, icon: 'wind', bg: 'bg-blue-trans', color: 'icon-blue', show: acs > 0 },
    { name: 'Water Pump (1 HP)', qty: pumps, icon: 'droplet', bg: 'bg-emerald-trans', color: 'icon-emerald', show: pumps > 0 },
    { name: 'Refrigerator', qty: fridges, icon: 'snowflake', bg: 'bg-green-trans', color: 'icon-green', show: fridges > 0 },
    { name: 'LED TVs', qty: tvs, icon: 'tv', bg: 'bg-amber-trans', color: 'icon-amber', show: tvs > 0 },
    { name: 'Ceiling Fans', qty: fans, icon: 'fan', bg: 'bg-emerald-trans', color: 'icon-emerald', show: fans > 0 },
    { name: 'LED Lights', qty: lights, icon: 'lightbulb', bg: 'bg-amber-trans', color: 'icon-amber', show: lights > 0 }
  ];
  
  let html = '';
  appliances.forEach(app => {
    if (app.show) {
      html += `
        <div class="appliance-card">
          <div class="appliance-icon-container ${app.bg}">
            <i data-lucide="${app.icon}" class="${app.color}"></i>
          </div>
          <div class="appliance-info">
            <span class="appliance-qty">${app.qty} Units</span>
            <span class="appliance-name">${app.name}</span>
          </div>
        </div>
      `;
    }
  });
  
  if (html === '') {
    container.innerHTML = `<p class="text-muted text-center" style="grid-column: 1 / -1; padding: 20px 0;">Configure your bill or select system parameters to see matching appliances.</p>`;
  } else {
    container.innerHTML = html;
  }
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Charts Management: Render Chart.js
function renderChart() {
  if (!state.projections || state.projections.length === 0) return;
  
  const ctx = document.getElementById('roiChart').getContext('2d');
  
  if (state.chart) {
    state.chart.destroy();
  }
  
  const years = [];
  const cumulativeData = [];
  const billsBefore = [];
  const billsAfter = [];
  
  state.projections.forEach(p => {
    if (p.year > 0) {
      years.push(`Yr ${p.year}`);
      cumulativeData.push(p.cumulativeCashFlow);
      const beforeVal = isNaN(p.billWithoutSolar) ? 0 : p.billWithoutSolar;
      const afterVal = isNaN(p.billWithSolar) ? 0 : p.billWithSolar;
      billsBefore.push(beforeVal / 12);
      billsAfter.push(afterVal / 12);
    }
  });

  const isSavingsTab = state.activeChartTab === 'savings';
  let chartConfig = {};
  
  if (isSavingsTab) {
    chartConfig = {
      type: 'line',
      data: {
        labels: years,
        datasets: [{
          label: 'Net Cumulative Savings (Rs.)',
          data: cumulativeData,
          borderColor: '#f59e0b',
          borderWidth: 3,
          backgroundColor: 'rgba(245, 158, 11, 0.05)',
          fill: true,
          tension: 0.3,
          pointBackgroundColor: '#f59e0b',
          pointHoverRadius: 7,
          pointRadius: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            padding: 12,
            backgroundColor: '#0f162a',
            titleFont: { family: 'Outfit', size: 13 },
            bodyFont: { family: 'Inter', size: 12 },
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) label += ': ';
                if (context.parsed.y !== null) {
                  label += (context.parsed.y >= 0 ? '+' : '') + 'Rs. ' + context.parsed.y.toLocaleString();
                }
                return label;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { color: '#64748b', font: { family: 'Inter', size: 10 } }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { 
              color: '#64748b', 
              font: { family: 'Inter', size: 10 },
              callback: value => 'Rs. ' + value.toLocaleString()
            }
          }
        }
      }
    };
  } else {
    const samples = [0, 4, 9, 14, 19, 24]; 
    const labels = samples.map(idx => `Year ${idx + 1}`);
    const beforeSample = samples.map(idx => billsBefore[idx]);
    const afterSample = samples.map(idx => billsAfter[idx]);
    
    chartConfig = {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Utility Cost (Before Solar)',
            data: beforeSample,
            backgroundColor: 'rgba(100, 116, 139, 0.6)',
            borderRadius: 4
          },
          {
            label: 'Remaining Utility Cost (With Solar)',
            data: afterSample,
            backgroundColor: '#f59e0b',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: '#f8fafc',
              font: { family: 'Inter', size: 11 }
            }
          },
          tooltip: {
            padding: 12,
            backgroundColor: '#0f162a',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            callbacks: {
              label: function(context) {
                return `${context.dataset.label}: Rs. ${Math.round(context.parsed.y)}/mo`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748b', font: { family: 'Inter', size: 10 } }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { 
              color: '#64748b', 
              font: { family: 'Inter', size: 10 },
              callback: value => 'Rs. ' + value
            }
          }
        }
      }
    };
  }
  state.chart = new Chart(ctx, chartConfig);
}

function updateCalculationsAndCharts() {
  calculateSolarROI();
  if (state.chart) {
    renderChart();
  }
}

// Compress and resize image before upload
function compressAndResizeImage(file, maxDimension = 1200, quality = 0.8) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => {
        resolve(e.target.result); 
      };
      img.src = e.target.result;
    };
    reader.onerror = () => {
      resolve("");
    };
    reader.readAsDataURL(file);
  });
}

// Smooth progress bar animation
let progressInterval = null;
function startSmoothProgressBar() {
  if (progressInterval) clearInterval(progressInterval);
  els.scanProgress.classList.remove('bg-danger');
  let progress = 5;
  els.scanProgress.style.width = '5%';
  
  progressInterval = setInterval(() => {
    if (progress < 40) {
      progress += Math.floor(Math.random() * 5) + 2; 
    } else if (progress < 75) {
      progress += Math.floor(Math.random() * 3) + 1; 
    } else if (progress < 96) {
      progress += 0.5; 
    }
    
    if (progress > 96) progress = 96;
    els.scanProgress.style.width = `${Math.round(progress)}%`;
  }, 100);
}

function stopProgressBar(success = true) {
  if (progressInterval) {
    clearInterval(progressInterval);
    progressInterval = null;
  }
  if (success) {
    els.scanProgress.style.width = '100%';
  } else {
    els.scanProgress.classList.add('bg-danger');
  }
}

// Programmatic Self-Correction for Extracted Billing Values
function selfCorrectParsedValues(averageMonthlyBill, currentTariffRate, totalKwh) {
  let bill = parseFloat(averageMonthlyBill);
  let tariff = parseFloat(currentTariffRate);
  let kwh = parseFloat(totalKwh);
  
  if ((isNaN(tariff) || tariff <= 0) && !isNaN(bill) && bill > 0 && !isNaN(kwh) && kwh > 0) {
    tariff = bill / kwh;
  }
  if ((isNaN(bill) || bill <= 0) && !isNaN(tariff) && tariff > 0 && !isNaN(kwh) && kwh > 0) {
    bill = kwh * tariff;
  }

  if (isNaN(tariff) || tariff < 15 || tariff > 80) {
    if (!isNaN(bill) && bill > 0) {
      if (bill > 50000) {
        tariff = 55.00; 
      } else if (bill > 25000) {
        tariff = 45.00; 
      } else if (bill > 10000) {
        tariff = 38.00; 
      } else {
        tariff = 28.00; 
      }
    } else {
      tariff = 42.00; 
    }
  }

  if (isNaN(bill) || bill <= 0) {
    if (!isNaN(kwh) && kwh > 0) {
      bill = kwh * tariff;
    } else {
      bill = 25000; 
    }
  }
  
  return {
    bill: Math.round(bill),
    tariff: Math.round(tariff * 100) / 100
  };
}

function parseExtractedJson(text) {
  let cleanText = text.trim();
  if (cleanText.startsWith("```")) {
    cleanText = cleanText.replace(/^```(?:json)?\n?/i, "");
    cleanText = cleanText.replace(/\n?```$/, "");
  }
  
  const jsonStart = cleanText.indexOf('{');
  const jsonEnd = cleanText.lastIndexOf('}');
  if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
    cleanText = cleanText.substring(jsonStart, jsonEnd + 1);
  }
  return JSON.parse(cleanText.trim());
}

// Logic: Image Upload and Bill Processing
function handleUploadedFiles(files) {
  if (files.length === 0) return;
  const file = files[0];
  
  if (!file.type.startsWith('image/')) {
    alert('Please upload an image file (PNG, JPG, or JPEG).');
    return;
  }
  
  els.dropzoneIdle.classList.add('hidden');
  els.dropzoneSuccess.classList.add('hidden');
  els.dropzoneScanning.classList.remove('hidden');
  
  els.billImagePreview.src = "";
  startSmoothProgressBar();
  els.scanningStatus.innerHTML = `Optimizing image...`;
  
  compressAndResizeImage(file, 1200, 0.8)
    .then((compressedDataUrl) => {
      if (!compressedDataUrl) {
        throw new Error("Failed to process image.");
      }
      
      els.billImagePreview.src = compressedDataUrl;
      els.scanningStatus.innerHTML = `Scanning bill details...`;
      
      if (state.apiKey || window.location.hostname !== 'localhost') {
        processBillWithScanner(file, compressedDataUrl);
      } else {
        processBillMock(file);
      }
    })
    .catch((error) => {
      console.error("Image optimization error:", error);
      showScanFallbackError("Failed to optimize image: " + error.message);
    });
}

// Real Scanner API Integration
async function processBillWithScanner(file, base64DataUrl) {
  startSmoothProgressBar();
  
  try {
    const base64Data = base64DataUrl && base64DataUrl.includes(',') ? base64DataUrl.split(',')[1] : base64DataUrl;
    const mimeType = 'image/jpeg'; 
    
    let response;
    let success = false;
    let data;
    let proxyErrorMsg = '';

    try {
      response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ mimeType, base64Data })
      });
      
      if (response.ok) {
        data = await response.json();
        success = true;
      } else {
        const text = await response.text();
        try {
          const errObj = JSON.parse(text);
          proxyErrorMsg = errObj.error || `Status ${response.status}`;
        } catch (e) {
          proxyErrorMsg = `Status ${response.status}`;
        }
        console.warn(`Proxy analysis returned status ${response.status}: ${proxyErrorMsg}`);
      }
    } catch (proxyError) {
      proxyErrorMsg = proxyError.message;
      console.warn("Vercel Proxy analysis unavailable or failed:", proxyError.message);
    }

    if (!success) {
      if (!state.apiKey) {
        let details = "Proxy scanner failed";
        if (proxyErrorMsg) details += ` (${proxyErrorMsg})`;
        details += ". No client-side API Key is configured.";
        throw new Error(details);
      }
      
      console.log("Routing request directly to Gemini API client-side...");
      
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

      response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${state.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Scanner service failed with status ${response.status}: ${errorText}`);
      }
      
      const resData = await response.json();
      const textResponse = resData.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textResponse) {
        throw new Error("Empty response received from scanner model.");
      }
      
      data = parseExtractedJson(textResponse);
      success = true;
    }

    const corrected = selfCorrectParsedValues(
      data.averageMonthlyBill || data.monthlyBill,
      data.currentTariffRate || data.tariffRate,
      data.totalKwh
    );
    
    stopProgressBar(true);
    
    setTimeout(() => {
      if (els.verifyMonthlyBillInput) {
        els.verifyMonthlyBillInput.value = corrected.bill;
      }
      if (els.verifyTariffRateInput) {
        els.verifyTariffRateInput.value = corrected.tariff.toFixed(2);
      }
      
      const successTitle = els.dropzoneSuccess.querySelector('.success-text');
      const successDesc = els.dropzoneSuccess.querySelector('.success-details');
      const verifyFields = els.dropzoneSuccess.querySelector('.verification-fields');
      const applyBtn = document.getElementById('btn-confirm-apply');
      const checkIcon = els.dropzoneSuccess.querySelector('.success-icon-container i');
      
      if (successTitle) successTitle.textContent = "Verify Extracted Details";
      if (successDesc) successDesc.textContent = "Confirm or edit the scanned values below:";
      if (verifyFields) verifyFields.style.display = 'grid';
      if (applyBtn) applyBtn.style.display = 'block';
      if (checkIcon) {
        checkIcon.setAttribute('data-lucide', 'clipboard-check');
        checkIcon.parentElement.style.color = 'var(--color-amber)';
        if (window.lucide) {
          window.lucide.createIcons();
        }
      }

      els.dropzoneScanning.classList.add('hidden');
      els.dropzoneSuccess.classList.remove('hidden');
    }, 400);

  } catch (error) {
    stopProgressBar(false);
    console.error("Scanner Analysis Error:", error);
    showScanFallbackError(error.message);
  }
}

// Fallback error renderer that transitions to a smart mock
function showScanFallbackError(errMsg) {
  els.scanningStatus.innerHTML = `
    <span class="status-error" style="display: block; margin-bottom: 8px;">Scan Failed: ${errMsg}</span>
    <button class="btn btn-xs btn-outline" id="btn-open-settings-fallback" style="margin-top: 4px; padding: 4px 10px; font-size: 0.75rem;">Configure API Key</button>
  `;
  els.scanProgress.classList.add('bg-danger');
  
  setTimeout(() => {
    const fallbackBtn = document.getElementById('btn-open-settings-fallback');
    if (fallbackBtn) {
      fallbackBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        els.settingsModal.classList.remove('hidden');
        els.apiKeyStatusMsg.innerHTML = '';
      });
    }
  }, 100);
  
  setTimeout(() => {
    els.scanProgress.classList.remove('bg-danger');
    const mockBill = 32000;
    const mockTariff = 45.00;
    
    if (els.verifyMonthlyBillInput) {
      els.verifyMonthlyBillInput.value = Math.round(mockBill);
    }
    if (els.verifyTariffRateInput) {
      els.verifyTariffRateInput.value = mockTariff.toFixed(2);
    }
    
    const successTitle = els.dropzoneSuccess.querySelector('.success-text');
    const successDesc = els.dropzoneSuccess.querySelector('.success-details');
    const verifyFields = els.dropzoneSuccess.querySelector('.verification-fields');
    const applyBtn = document.getElementById('btn-confirm-apply');
    const checkIcon = els.dropzoneSuccess.querySelector('.success-icon-container i');
    
    if (successTitle) successTitle.textContent = "Verify Extracted Details";
    if (successDesc) {
      successDesc.innerHTML = `Scan failed. Loaded simulated values. Verify or edit:`;
    }
    if (verifyFields) verifyFields.style.display = 'grid';
    if (applyBtn) applyBtn.style.display = 'block';
    if (checkIcon) {
      checkIcon.setAttribute('data-lucide', 'clipboard-check');
      checkIcon.parentElement.style.color = 'var(--color-amber)';
      if (window.lucide) {
        window.lucide.createIcons();
      }
    }

    els.dropzoneScanning.classList.add('hidden');
    els.dropzoneSuccess.classList.remove('hidden');
  }, 4000);
}

// Interactive Mock Scan Simulation (Runs if no Gemini Key provided)
function processBillMock(file) {
  startSmoothProgressBar();
  els.scanningStatus.innerHTML = `Simulating scan...`;
  
  setTimeout(() => {
    stopProgressBar(true);
    
    const mockBill = Math.floor(Math.random() * 60000) + 15000;
    const mockTariff = Math.round((Math.random() * 35 + 30) * 10) / 10;
    
    if (els.verifyMonthlyBillInput) {
      els.verifyMonthlyBillInput.value = Math.round(mockBill);
    }
    if (els.verifyTariffRateInput) {
      els.verifyTariffRateInput.value = mockTariff.toFixed(2);
    }
    
    const successTitle = els.dropzoneSuccess.querySelector('.success-text');
    const successDesc = els.dropzoneSuccess.querySelector('.success-details');
    const verifyFields = els.dropzoneSuccess.querySelector('.verification-fields');
    const applyBtn = document.getElementById('btn-confirm-apply');
    const checkIcon = els.dropzoneSuccess.querySelector('.success-icon-container i');
    
    if (successTitle) successTitle.textContent = "Verify Extracted Details";
    if (successDesc) successDesc.textContent = "Confirm or edit the scanned simulated values below:";
    if (verifyFields) verifyFields.style.display = 'grid';
    if (applyBtn) applyBtn.style.display = 'block';
    if (checkIcon) {
      checkIcon.setAttribute('data-lucide', 'clipboard-check');
      checkIcon.parentElement.style.color = 'var(--color-amber)';
      if (window.lucide) {
        window.lucide.createIcons();
      }
    }

    els.dropzoneScanning.classList.add('hidden');
    els.dropzoneSuccess.classList.remove('hidden');
  }, 1800);
}

// Sample Bills data injection
function loadSampleBill(type) {
  els.dropzoneIdle.classList.add('hidden');
  els.dropzoneSuccess.classList.add('hidden');
  els.dropzoneScanning.classList.remove('hidden');
  
  els.scanningStatus.textContent = `Loading sample data...`;
  
  let progress = 0;
  const interval = setInterval(() => {
    progress += 20;
    if (progress >= 100) {
      clearInterval(interval);
      
      let bill = 25000;
      let tariff = 42.00;
      let sunHours = 5.0;
      let battery = 0;
      
      if (type === 'residential-low') {
        bill = 12500;
        tariff = 38.00;
        sunHours = 5.2;
        battery = 0;
      } else if (type === 'residential-high') {
        bill = 55000;
        tariff = 52.00;
        sunHours = 4.2;
        battery = 15; 
      }
      
      state.sunHours = sunHours;
      state.batteryCapacity = battery;
      els.sunHoursInput.value = sunHours;
      els.valSunHours.textContent = `${sunHours.toFixed(1)} hrs`;
      els.batteryCapacityInput.value = battery;
      els.valBatteryCapacity.textContent = `${battery} kWh`;

      if (els.verifyMonthlyBillInput) {
        els.verifyMonthlyBillInput.value = Math.round(bill);
      }
      if (els.verifyTariffRateInput) {
        els.verifyTariffRateInput.value = tariff.toFixed(2);
      }
      
      const successTitle = els.dropzoneSuccess.querySelector('.success-text');
      const successDesc = els.dropzoneSuccess.querySelector('.success-details');
      const verifyFields = els.dropzoneSuccess.querySelector('.verification-fields');
      const applyBtn = document.getElementById('btn-confirm-apply');
      const checkIcon = els.dropzoneSuccess.querySelector('.success-icon-container i');
      
      if (successTitle) successTitle.textContent = "Verify Extracted Details";
      if (successDesc) {
        successDesc.innerHTML = `Loaded: <strong>${type === 'residential-low' ? 'Residential Low' : 'Residential High'}</strong>. Confirm or edit values:`;
      }
      if (verifyFields) verifyFields.style.display = 'grid';
      if (applyBtn) applyBtn.style.display = 'block';
      if (checkIcon) {
        checkIcon.setAttribute('data-lucide', 'clipboard-check');
        checkIcon.parentElement.style.color = 'var(--color-amber)';
        if (window.lucide) {
          window.lucide.createIcons();
        }
      }

      els.dropzoneScanning.classList.add('hidden');
      els.dropzoneSuccess.classList.remove('hidden');
    }
    els.scanProgress.style.width = `${progress}%`;
  }, 100);
}

// Reset Dropzone UI
function resetScanUI() {
  els.billFileInput.value = '';
  els.billImagePreview.src = '';
  els.dropzoneScanning.classList.add('hidden');
  els.dropzoneSuccess.classList.add('hidden');
  els.dropzoneIdle.classList.remove('hidden');
  
  state.monthlyBill = 0;
  state.tariffRate = 0;
  state.sunHours = 0;
  state.batteryCapacity = 0;
  
  els.monthlyBillInput.value = 0;
  els.valMonthlyBill.textContent = 'Rs. 0';
  els.tariffRateInput.value = 0;
  els.valTariffRate.textContent = 'Rs. 0.00';
  els.sunHoursInput.value = 0;
  els.valSunHours.textContent = '0.0 hrs';
  els.batteryCapacityInput.value = 0;
  els.valBatteryCapacity.textContent = '0 kWh';
  
  saveStateToLocalStorage();
  updateCalculationsAndCharts();
}

// Render the custom load profiler table and calculate summary metrics
function renderCustomAppliances() {
  if (!els.profilerTbody) return;
  
  let html = '';
  let totalPeakKw = 0;
  let totalDailyKwh = 0;
  
  state.customAppliances.forEach(app => {
    const dailyKwh = (app.qty * app.watts * app.hours) / 1000;
    totalPeakKw += (app.qty * app.watts) / 1000;
    totalDailyKwh += dailyKwh;
    
    html += `
      <tr>
        <td><strong>${app.name}</strong></td>
        <td>${app.qty}</td>
        <td>${app.watts} W</td>
        <td>${app.hours} hrs</td>
        <td class="text-green font-semibold">${dailyKwh.toFixed(2)} kWh</td>
        <td>
          <button class="btn-delete-appliance" onclick="deleteCustomAppliance(${app.id})" title="Delete Appliance">
            <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
          </button>
        </td>
      </tr>
    `;
  });
  
  if (state.customAppliances.length === 0) {
    html = `<tr><td colspan="6" class="text-center text-muted" style="padding: 24px;">No appliances added. Use the form below to size your home load.</td></tr>`;
  }
  
  els.profilerTbody.innerHTML = html;
  
  // Update summaries
  els.profValPeak.textContent = `${totalPeakKw.toFixed(2)} kW`;
  els.profValDaily.textContent = `${totalDailyKwh.toFixed(2)} kWh`;
  els.profValMonthly.textContent = `${(totalDailyKwh * 30).toFixed(0)} kWh`;
  els.badgeProfilerTotal.textContent = `${totalDailyKwh.toFixed(1)} kWh/day`;
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
  
  // Recalculate combined demand whenever appliance list changes
  updateCalculationsAndCharts();
}

// Delete custom appliance by ID
function deleteCustomAppliance(id) {
  state.customAppliances = state.customAppliances.filter(app => app.id !== id);
  saveStateToLocalStorage();
  renderCustomAppliances();
}

// Bind to window for inline onclick handler safety
window.deleteCustomAppliance = deleteCustomAppliance;
