// DOM Elements
const connectionStatus = document.getElementById('connectionStatus');
const statusText = document.getElementById('statusText');
const deviceNameInput = document.getElementById('deviceName');
const tempLowInput = document.getElementById('tempLow');
const tempHighInput = document.getElementById('tempHigh');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const successModal = document.getElementById('successModal');
const currentTempEl = document.getElementById('currentTemp');
const currentHumidityEl = document.getElementById('currentHumidity');

// WebSocket connection
let ws = null;
let reconnectInterval = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadConfig();
    connectWebSocket();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    saveBtn.addEventListener('click', saveConfig);
    cancelBtn.addEventListener('click', () => {
        window.location.href = 'index.html';
    });
}

// WebSocket Connection
function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('WebSocket connected');
            updateConnectionStatus(true);
            clearInterval(reconnectInterval);
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                updateCurrentStatus(data);
            } catch (error) {
                console.error('Error parsing WebSocket message:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        ws.onclose = () => {
            console.log('WebSocket disconnected');
            updateConnectionStatus(false);
            reconnectInterval = setInterval(() => {
                console.log('Attempting to reconnect...');
                connectWebSocket();
            }, 5000);
        };
    } catch (error) {
        console.error('Error creating WebSocket:', error);
        updateConnectionStatus(false);
    }
}

// Update connection status display
function updateConnectionStatus(connected) {
    const dot = connectionStatus.querySelector('.dot');
    if (connected) {
        dot.classList.remove('offline');
        dot.classList.add('online');
        statusText.textContent = 'Connected';
    } else {
        dot.classList.remove('online');
        dot.classList.add('offline');
        statusText.textContent = 'Disconnected';
    }
}

// Update current status display
function updateCurrentStatus(data) {
    if (data.temperature !== undefined) {
        currentTempEl.textContent = data.temperature.toFixed(1);
    }
    if (data.humidity !== undefined) {
        currentHumidityEl.textContent = data.humidity.toFixed(1);
    }
}

// Load configuration
async function loadConfig() {
    try {
        const response = await fetch('/api/config');
        if (response.ok) {
            const config = await response.json();
            deviceNameInput.value = config.deviceName || '';
            tempLowInput.value = config.tempThresholdLow || 2.0;
            tempHighInput.value = config.tempThresholdHigh || 8.0;
        }
    } catch (error) {
        console.error('Error loading config:', error);
    }
}

// Save configuration
async function saveConfig() {
    const config = {
        deviceName: deviceNameInput.value,
        tempThresholdLow: parseFloat(tempLowInput.value),
        tempThresholdHigh: parseFloat(tempHighInput.value)
    };

    // Validation
    if (!config.deviceName) {
        alert('Please enter a device name');
        return;
    }

    if (isNaN(config.tempThresholdLow) || isNaN(config.tempThresholdHigh)) {
        alert('Please enter valid temperature thresholds');
        return;
    }

    if (config.tempThresholdLow >= config.tempThresholdHigh) {
        alert('Low threshold must be less than high threshold');
        return;
    }

    try {
        const response = await fetch('/api/config', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(config)
        });

        if (response.ok) {
            showSuccessModal();
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        } else {
            alert('Failed to save configuration');
        }
    } catch (error) {
        console.error('Error saving config:', error);
        alert('Error saving configuration');
    }
}

// Show success modal
function showSuccessModal() {
    successModal.style.display = 'flex';
}

// Close modal
function closeModal() {
    successModal.style.display = 'none';
}
