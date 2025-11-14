// WebSocket connection
let ws = null;
let reconnectInterval = null;

// DOM Elements
const connectionStatus = document.getElementById('connectionStatus');
const statusText = document.getElementById('statusText');
const temperatureEl = document.getElementById('temperature');
const humidityEl = document.getElementById('humidity');
const thresholdLowEl = document.getElementById('thresholdLow');
const thresholdHighEl = document.getElementById('thresholdHigh');
const tempStatusEl = document.getElementById('tempStatus');
const lastUpdateEl = document.getElementById('lastUpdate');
const deviceIdEl = document.getElementById('deviceId');
const fullscreenToggle = document.getElementById('fullscreenToggle');

// Configuration
let config = {
    tempThresholdLow: 2.0,
    tempThresholdHigh: 8.0,
    deviceName: 'Cooler_Monitor_01'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    connectWebSocket();
    loadConfig();
    setupFullscreen();
    drawCoolerCrossSection();
    setupAbsoluteHumidityCalculations();
    setupResetButton();
    setupBaselineButton();
    setupMouseCoordinates();
});

// Mouse coordinates tracker
function setupMouseCoordinates() {
    const mouseXEl = document.getElementById('mouseX');
    const mouseYEl = document.getElementById('mouseY');
    const coolerSection = document.querySelector('.cooler-section');

    if (mouseXEl && mouseYEl && coolerSection) {
        coolerSection.addEventListener('mousemove', (e) => {
            const rect = coolerSection.getBoundingClientRect();
            const x = Math.round(e.clientX - rect.left);
            const y = Math.round(e.clientY - rect.top);
            mouseXEl.textContent = x;
            mouseYEl.textContent = y;
        });
    }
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
                updateDisplay(data);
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
            // Try to reconnect every 5 seconds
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

// Update display with data
function updateDisplay(data) {
    if (data.temperature !== undefined) {
        temperatureEl.textContent = data.temperature.toFixed(1);
        updateTempStatus(data.temperature);
    }

    if (data.humidity !== undefined) {
        humidityEl.textContent = data.humidity.toFixed(1) + '%';
    }

    if (data.tempThresholdLow !== undefined) {
        config.tempThresholdLow = data.tempThresholdLow;
        thresholdLowEl.textContent = data.tempThresholdLow.toFixed(1);
    }

    if (data.tempThresholdHigh !== undefined) {
        config.tempThresholdHigh = data.tempThresholdHigh;
        thresholdHighEl.textContent = data.tempThresholdHigh.toFixed(1);
    }

    if (data.deviceName) {
        config.deviceName = data.deviceName;
        deviceIdEl.textContent = data.deviceName;
    }

    updateLastUpdate();
}

// Update temperature status
function updateTempStatus(temp) {
    const statusTextEl = tempStatusEl.querySelector('.status-text');

    tempStatusEl.classList.remove('normal', 'low', 'high');

    if (temp < config.tempThresholdLow) {
        tempStatusEl.classList.add('low');
        statusTextEl.textContent = '⚠️ Temperature Too Low';
    } else if (temp > config.tempThresholdHigh) {
        tempStatusEl.classList.add('high');
        statusTextEl.textContent = '⚠️ Temperature Too High';
    } else {
        tempStatusEl.classList.add('normal');
        statusTextEl.textContent = '✓ Temperature Normal';
    }
}

// Load configuration
async function loadConfig() {
    try {
        const response = await fetch('/api/config');
        if (response.ok) {
            const data = await response.json();
            config = data;
            thresholdLowEl.textContent = data.tempThresholdLow.toFixed(1);
            thresholdHighEl.textContent = data.tempThresholdHigh.toFixed(1);
            deviceIdEl.textContent = data.deviceName;
        }
    } catch (error) {
        console.error('Error loading config:', error);
    }
}

// Update last update timestamp
function updateLastUpdate() {
    const now = new Date();
    lastUpdateEl.textContent = now.toLocaleTimeString();
}

// Fullscreen toggle
function setupFullscreen() {
    if (fullscreenToggle) {
        fullscreenToggle.addEventListener('click', () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
            } else {
                document.exitFullscreen();
            }
        });
    }
}

// Draw Evaporative Cooler Cross-Section
function drawCoolerCrossSection() {
    const svg = document.getElementById('coolerSvg');
    if (!svg) return;

    // Clear existing content
    svg.innerHTML = '';

    const svgNS = "http://www.w3.org/2000/svg";

    // Outer housing/walls
    const housing = document.createElementNS(svgNS, 'rect');
    housing.setAttribute('x', '50');
    housing.setAttribute('y', '50');
    housing.setAttribute('width', '300');
    housing.setAttribute('height', '250');
    housing.setAttribute('class', 'cooler-wall');
    housing.setAttribute('rx', '5');
    svg.appendChild(housing);

    // Water pool at bottom
    const waterPoolHeight = 60; // Max height of water pool
    const currentWaterLevel = 40; // Current water level (0-60, can be adjusted later)

    // Water pool container background
    const waterPoolBg = document.createElementNS(svgNS, 'rect');
    waterPoolBg.setAttribute('x', '60');
    waterPoolBg.setAttribute('y', String(300 - waterPoolHeight));
    waterPoolBg.setAttribute('width', '280');
    waterPoolBg.setAttribute('height', String(waterPoolHeight));
    waterPoolBg.setAttribute('fill', '#1a3a52');
    waterPoolBg.setAttribute('stroke', 'var(--border-color)');
    waterPoolBg.setAttribute('stroke-width', '1');
    svg.appendChild(waterPoolBg);

    // Actual water level (blue)
    const waterLevel = document.createElementNS(svgNS, 'rect');
    waterLevel.setAttribute('id', 'waterLevelBar');
    waterLevel.setAttribute('x', '60');
    waterLevel.setAttribute('y', String(300 - currentWaterLevel));
    waterLevel.setAttribute('width', '280');
    waterLevel.setAttribute('height', String(currentWaterLevel));
    waterLevel.setAttribute('fill', 'var(--accent-blue)');
    waterLevel.setAttribute('opacity', '0.7');
    svg.appendChild(waterLevel);

    // Water level indicator line
    const waterLevelLine = document.createElementNS(svgNS, 'line');
    waterLevelLine.setAttribute('id', 'waterLevelLine');
    waterLevelLine.setAttribute('x1', '60');
    waterLevelLine.setAttribute('y1', String(300 - currentWaterLevel));
    waterLevelLine.setAttribute('x2', '340');
    waterLevelLine.setAttribute('y2', String(300 - currentWaterLevel));
    waterLevelLine.setAttribute('stroke', '#00ffff');
    waterLevelLine.setAttribute('stroke-width', '2');
    waterLevelLine.setAttribute('stroke-dasharray', '5,3');
    svg.appendChild(waterLevelLine);

    // Water level percentage text - REMOVED for clarity

    // 4. Water sensor (in water pool at bottom)
    const waterSensor = document.createElementNS(svgNS, 'rect');
    waterSensor.setAttribute('x', '187');
    waterSensor.setAttribute('y', '275');
    waterSensor.setAttribute('width', '25');
    waterSensor.setAttribute('height', '20');
    waterSensor.setAttribute('fill', '#000000');
    waterSensor.setAttribute('stroke', '#666666');
    waterSensor.setAttribute('stroke-width', '1');
    waterSensor.setAttribute('rx', '2');
    svg.appendChild(waterSensor);

    // Small indicator dots on water sensor box
    const waterDot1 = document.createElementNS(svgNS, 'circle');
    waterDot1.setAttribute('cx', '194');
    waterDot1.setAttribute('cy', '282');
    waterDot1.setAttribute('r', '2');
    waterDot1.setAttribute('fill', '#ff0000'); // Temperature
    svg.appendChild(waterDot1);

    const waterDot2 = document.createElementNS(svgNS, 'circle');
    waterDot2.setAttribute('cx', '204');
    waterDot2.setAttribute('cy', '282');
    waterDot2.setAttribute('r', '2');
    waterDot2.setAttribute('fill', '#ffff00'); // Water quality - opacity
    svg.appendChild(waterDot2);

    const waterDot3 = document.createElementNS(svgNS, 'circle');
    waterDot3.setAttribute('cx', '199');
    waterDot3.setAttribute('cy', '288');
    waterDot3.setAttribute('r', '2');
    waterDot3.setAttribute('fill', '#ff00ff'); // Water quality - other
    svg.appendChild(waterDot3);

    // Background rectangle for water sensor values (immediately to the right of sensor)
    const waterBg = document.createElementNS(svgNS, 'rect');
    waterBg.setAttribute('x', '213');
    waterBg.setAttribute('y', '260');
    waterBg.setAttribute('width', '75');
    waterBg.setAttribute('height', '52');
    waterBg.setAttribute('fill', 'rgba(0, 0, 0, 0.85)');
    waterBg.setAttribute('stroke', '#ffffff');
    waterBg.setAttribute('stroke-width', '1');
    waterBg.setAttribute('rx', '3');
    svg.appendChild(waterBg);

    // Water sensor values display (beside sensor on the right)
    const waterTempText = document.createElementNS(svgNS, 'text');
    waterTempText.setAttribute('id', 'waterTempValue');
    waterTempText.setAttribute('x', '215');
    waterTempText.setAttribute('y', '275');
    waterTempText.setAttribute('class', 'label-text');
    waterTempText.setAttribute('text-anchor', 'start');
    waterTempText.setAttribute('font-size', '14');
    waterTempText.setAttribute('fill', '#ff6666');
    waterTempText.textContent = '100.0°F';
    svg.appendChild(waterTempText);

    const waterOpacityText = document.createElementNS(svgNS, 'text');
    waterOpacityText.setAttribute('id', 'waterOpacityValue');
    waterOpacityText.setAttribute('x', '215');
    waterOpacityText.setAttribute('y', '291');
    waterOpacityText.setAttribute('class', 'label-text');
    waterOpacityText.setAttribute('text-anchor', 'start');
    waterOpacityText.setAttribute('font-size', '14');
    waterOpacityText.setAttribute('fill', '#ffff66');
    waterOpacityText.textContent = '100';
    svg.appendChild(waterOpacityText);

    const waterOtherText = document.createElementNS(svgNS, 'text');
    waterOtherText.setAttribute('id', 'waterOtherValue');
    waterOtherText.setAttribute('x', '215');
    waterOtherText.setAttribute('y', '307');
    waterOtherText.setAttribute('class', 'label-text');
    waterOtherText.setAttribute('text-anchor', 'start');
    waterOtherText.setAttribute('font-size', '14');
    waterOtherText.setAttribute('fill', '#ff66ff');
    waterOtherText.textContent = '100';
    svg.appendChild(waterOtherText);

    // Left cooling pad (adjusted to not overlap water pool)
    const padHeight = 130; // Reduced from 150 to accommodate water pool
    const leftPad = document.createElementNS(svgNS, 'rect');
    leftPad.setAttribute('x', '60');
    leftPad.setAttribute('y', '100');
    leftPad.setAttribute('width', '30');
    leftPad.setAttribute('height', String(padHeight));
    leftPad.setAttribute('class', 'cooler-pad');
    svg.appendChild(leftPad);

    // Add texture pattern to left pad
    for (let i = 0; i < 4; i++) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', '60');
        line.setAttribute('y1', String(110 + i * 30));
        line.setAttribute('x2', '90');
        line.setAttribute('y2', String(110 + i * 30));
        line.setAttribute('stroke', '#654321');
        line.setAttribute('stroke-width', '1');
        svg.appendChild(line);
    }

    // Right cooling pad (adjusted to not overlap water pool)
    const rightPad = document.createElementNS(svgNS, 'rect');
    rightPad.setAttribute('x', '310');
    rightPad.setAttribute('y', '100');
    rightPad.setAttribute('width', '30');
    rightPad.setAttribute('height', String(padHeight));
    rightPad.setAttribute('class', 'cooler-pad');
    svg.appendChild(rightPad);

    // Add texture pattern to right pad
    for (let i = 0; i < 4; i++) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', '310');
        line.setAttribute('y1', String(110 + i * 30));
        line.setAttribute('x2', '340');
        line.setAttribute('y2', String(110 + i * 30));
        line.setAttribute('stroke', '#654321');
        line.setAttribute('stroke-width', '1');
        svg.appendChild(line);
    }

    // Water distribution pipe at top
    const waterPipe = document.createElementNS(svgNS, 'line');
    waterPipe.setAttribute('x1', '60');
    waterPipe.setAttribute('y1', '90');
    waterPipe.setAttribute('x2', '340');
    waterPipe.setAttribute('y2', '90');
    waterPipe.setAttribute('class', 'water-line');
    svg.appendChild(waterPipe);

    // Water droplets falling onto pads
    const dropletPositions = [
        {x: 75, y: 95}, {x: 75, y: 105}, {x: 75, y: 115},
        {x: 325, y: 95}, {x: 325, y: 105}, {x: 325, y: 115}
    ];

    dropletPositions.forEach(pos => {
        const droplet = document.createElementNS(svgNS, 'circle');
        droplet.setAttribute('cx', String(pos.x));
        droplet.setAttribute('cy', String(pos.y));
        droplet.setAttribute('r', '3');
        droplet.setAttribute('class', 'water-droplet');
        svg.appendChild(droplet);
    });

    // Sensor boxes
    // 1. Outside input sensor (left side, outside cooler) - Moved up away from air flow arrows
    const outsideInputSensor = document.createElementNS(svgNS, 'rect');
    outsideInputSensor.setAttribute('x', '15');
    outsideInputSensor.setAttribute('y', '105');
    outsideInputSensor.setAttribute('width', '25');
    outsideInputSensor.setAttribute('height', '20');
    outsideInputSensor.setAttribute('fill', '#000000');
    outsideInputSensor.setAttribute('stroke', '#666666');
    outsideInputSensor.setAttribute('stroke-width', '1');
    outsideInputSensor.setAttribute('rx', '2');
    svg.appendChild(outsideInputSensor);

    // Small indicator dots on sensor box
    const outsideDot1 = document.createElementNS(svgNS, 'circle');
    outsideDot1.setAttribute('cx', '22');
    outsideDot1.setAttribute('cy', '112');
    outsideDot1.setAttribute('r', '2');
    outsideDot1.setAttribute('fill', '#ff0000');
    svg.appendChild(outsideDot1);

    const outsideDot2 = document.createElementNS(svgNS, 'circle');
    outsideDot2.setAttribute('cx', '32');
    outsideDot2.setAttribute('cy', '112');
    outsideDot2.setAttribute('r', '2');
    outsideDot2.setAttribute('fill', '#00ff00');
    svg.appendChild(outsideDot2);

    const outsideDot3 = document.createElementNS(svgNS, 'circle');
    outsideDot3.setAttribute('cx', '27');
    outsideDot3.setAttribute('cy', '118');
    outsideDot3.setAttribute('r', '2');
    outsideDot3.setAttribute('fill', '#0000ff');
    svg.appendChild(outsideDot3);

    // Label for outside input sensor - REMOVED for clarity

    // Line from ambient sensor to value display (horizontal to the left)
    const ambientLine = document.createElementNS(svgNS, 'line');
    ambientLine.setAttribute('x1', '15');
    ambientLine.setAttribute('x2', '5');
    ambientLine.setAttribute('y1', '115');
    ambientLine.setAttribute('y2', '115');
    ambientLine.setAttribute('stroke', '#666666');
    ambientLine.setAttribute('stroke-width', '1');
    ambientLine.setAttribute('stroke-dasharray', '2,2');
    svg.appendChild(ambientLine);

    // Background rectangle for ambient sensor values
    const ambientBg = document.createElementNS(svgNS, 'rect');
    ambientBg.setAttribute('x', '-90');
    ambientBg.setAttribute('y', '90');
    ambientBg.setAttribute('width', '95');
    ambientBg.setAttribute('height', '55');
    ambientBg.setAttribute('fill', 'rgba(0, 0, 0, 0.85)');
    ambientBg.setAttribute('stroke', '#ffffff');
    ambientBg.setAttribute('stroke-width', '1');
    ambientBg.setAttribute('rx', '3');
    svg.appendChild(ambientBg);

    // Ambient sensor values display (beside sensor on the left)
    const ambientTempText = document.createElementNS(svgNS, 'text');
    ambientTempText.setAttribute('id', 'ambientTempValue');
    ambientTempText.setAttribute('x', '2');
    ambientTempText.setAttribute('y', '107');
    ambientTempText.setAttribute('class', 'label-text');
    ambientTempText.setAttribute('text-anchor', 'end');
    ambientTempText.setAttribute('font-size', '14');
    ambientTempText.setAttribute('fill', '#ff6666');
    ambientTempText.textContent = '100.0°F';
    svg.appendChild(ambientTempText);

    const ambientRelHumText = document.createElementNS(svgNS, 'text');
    ambientRelHumText.setAttribute('id', 'ambientRelHumValue');
    ambientRelHumText.setAttribute('x', '2');
    ambientRelHumText.setAttribute('y', '122');
    ambientRelHumText.setAttribute('class', 'label-text');
    ambientRelHumText.setAttribute('text-anchor', 'end');
    ambientRelHumText.setAttribute('font-size', '14');
    ambientRelHumText.setAttribute('fill', '#66ff66');
    ambientRelHumText.textContent = '100.0%RH';
    svg.appendChild(ambientRelHumText);

    const ambientAbsHumText = document.createElementNS(svgNS, 'text');
    ambientAbsHumText.setAttribute('id', 'ambientAbsHumValue');
    ambientAbsHumText.setAttribute('x', '2');
    ambientAbsHumText.setAttribute('y', '137');
    ambientAbsHumText.setAttribute('class', 'label-text');
    ambientAbsHumText.setAttribute('text-anchor', 'end');
    ambientAbsHumText.setAttribute('font-size', '14');
    ambientAbsHumText.setAttribute('fill', '#66ffff');
    ambientAbsHumText.textContent = '100.0g/m³';
    svg.appendChild(ambientAbsHumText);

    // 2. Inside top sensor (inside cooler at top)
    const insideTopSensor = document.createElementNS(svgNS, 'rect');
    insideTopSensor.setAttribute('x', '187');
    insideTopSensor.setAttribute('y', '60');
    insideTopSensor.setAttribute('width', '25');
    insideTopSensor.setAttribute('height', '20');
    insideTopSensor.setAttribute('fill', '#000000');
    insideTopSensor.setAttribute('stroke', '#666666');
    insideTopSensor.setAttribute('stroke-width', '1');
    insideTopSensor.setAttribute('rx', '2');
    svg.appendChild(insideTopSensor);

    // Small indicator dots on inside sensor box
    const insideDot1 = document.createElementNS(svgNS, 'circle');
    insideDot1.setAttribute('cx', '194');
    insideDot1.setAttribute('cy', '67');
    insideDot1.setAttribute('r', '2');
    insideDot1.setAttribute('fill', '#ff0000');
    svg.appendChild(insideDot1);

    const insideDot2 = document.createElementNS(svgNS, 'circle');
    insideDot2.setAttribute('cx', '204');
    insideDot2.setAttribute('cy', '67');
    insideDot2.setAttribute('r', '2');
    insideDot2.setAttribute('fill', '#00ff00');
    svg.appendChild(insideDot2);

    const insideDot3 = document.createElementNS(svgNS, 'circle');
    insideDot3.setAttribute('cx', '199');
    insideDot3.setAttribute('cy', '73');
    insideDot3.setAttribute('r', '2');
    insideDot3.setAttribute('fill', '#0000ff');
    svg.appendChild(insideDot3);

    // Label for inside sensor - REMOVED for clarity

    // Background rectangle for inside sensor values (immediately to the left of sensor)
    const insideBg = document.createElementNS(svgNS, 'rect');
    insideBg.setAttribute('x', '90');
    insideBg.setAttribute('y', '45');
    insideBg.setAttribute('width', '95');
    insideBg.setAttribute('height', '52');
    insideBg.setAttribute('fill', 'rgba(0, 0, 0, 0.85)');
    insideBg.setAttribute('stroke', '#ffffff');
    insideBg.setAttribute('stroke-width', '1');
    insideBg.setAttribute('rx', '3');
    svg.appendChild(insideBg);

    // Inside sensor values display
    const insideTempText = document.createElementNS(svgNS, 'text');
    insideTempText.setAttribute('id', 'insideTempValue');
    insideTempText.setAttribute('x', '183');
    insideTempText.setAttribute('y', '60');
    insideTempText.setAttribute('class', 'label-text');
    insideTempText.setAttribute('text-anchor', 'end');
    insideTempText.setAttribute('font-size', '14');
    insideTempText.setAttribute('fill', '#ff6666');
    insideTempText.textContent = '100.0°F';
    svg.appendChild(insideTempText);

    const insideRelHumText = document.createElementNS(svgNS, 'text');
    insideRelHumText.setAttribute('id', 'insideRelHumValue');
    insideRelHumText.setAttribute('x', '183');
    insideRelHumText.setAttribute('y', '76');
    insideRelHumText.setAttribute('class', 'label-text');
    insideRelHumText.setAttribute('text-anchor', 'end');
    insideRelHumText.setAttribute('font-size', '14');
    insideRelHumText.setAttribute('fill', '#66ff66');
    insideRelHumText.textContent = '100.0%RH';
    svg.appendChild(insideRelHumText);

    const insideAbsHumText = document.createElementNS(svgNS, 'text');
    insideAbsHumText.setAttribute('id', 'insideAbsHumValue');
    insideAbsHumText.setAttribute('x', '183');
    insideAbsHumText.setAttribute('y', '92');
    insideAbsHumText.setAttribute('class', 'label-text');
    insideAbsHumText.setAttribute('text-anchor', 'end');
    insideAbsHumText.setAttribute('font-size', '14');
    insideAbsHumText.setAttribute('fill', '#66ffff');
    insideAbsHumText.textContent = '100.0g/m³';
    svg.appendChild(insideAbsHumText);

    // 3. Outside output sensor (right side, outside cooler) - Moved up away from air flow arrows
    const outsideOutputSensor = document.createElementNS(svgNS, 'rect');
    outsideOutputSensor.setAttribute('x', '360');
    outsideOutputSensor.setAttribute('y', '105');
    outsideOutputSensor.setAttribute('width', '25');
    outsideOutputSensor.setAttribute('height', '20');
    outsideOutputSensor.setAttribute('fill', '#000000');
    outsideOutputSensor.setAttribute('stroke', '#666666');
    outsideOutputSensor.setAttribute('stroke-width', '1');
    outsideOutputSensor.setAttribute('rx', '2');
    svg.appendChild(outsideOutputSensor);

    // Small indicator dots on output sensor box
    const outputDot1 = document.createElementNS(svgNS, 'circle');
    outputDot1.setAttribute('cx', '367');
    outputDot1.setAttribute('cy', '112');
    outputDot1.setAttribute('r', '2');
    outputDot1.setAttribute('fill', '#ff0000');
    svg.appendChild(outputDot1);

    const outputDot2 = document.createElementNS(svgNS, 'circle');
    outputDot2.setAttribute('cx', '377');
    outputDot2.setAttribute('cy', '112');
    outputDot2.setAttribute('r', '2');
    outputDot2.setAttribute('fill', '#00ff00');
    svg.appendChild(outputDot2);

    const outputDot3 = document.createElementNS(svgNS, 'circle');
    outputDot3.setAttribute('cx', '372');
    outputDot3.setAttribute('cy', '118');
    outputDot3.setAttribute('r', '2');
    outputDot3.setAttribute('fill', '#0000ff');
    svg.appendChild(outputDot3);

    // Label for output sensor - REMOVED for clarity

    // Line from output sensor to value display (horizontal to the right)
    const outputLine = document.createElementNS(svgNS, 'line');
    outputLine.setAttribute('x1', '385');
    outputLine.setAttribute('x2', '395');
    outputLine.setAttribute('y1', '115');
    outputLine.setAttribute('y2', '115');
    outputLine.setAttribute('stroke', '#666666');
    outputLine.setAttribute('stroke-width', '1');
    outputLine.setAttribute('stroke-dasharray', '2,2');
    svg.appendChild(outputLine);

    // Background rectangle for output sensor values
    const outputBg = document.createElementNS(svgNS, 'rect');
    outputBg.setAttribute('x', '398');
    outputBg.setAttribute('y', '90');
    outputBg.setAttribute('width', '95');
    outputBg.setAttribute('height', '55');
    outputBg.setAttribute('fill', 'rgba(0, 0, 0, 0.85)');
    outputBg.setAttribute('stroke', '#ffffff');
    outputBg.setAttribute('stroke-width', '1');
    outputBg.setAttribute('rx', '3');
    svg.appendChild(outputBg);

    // Output sensor values display (beside sensor on the right)
    const outputTempText = document.createElementNS(svgNS, 'text');
    outputTempText.setAttribute('id', 'outputTempValue');
    outputTempText.setAttribute('x', '400');
    outputTempText.setAttribute('y', '107');
    outputTempText.setAttribute('class', 'label-text');
    outputTempText.setAttribute('text-anchor', 'start');
    outputTempText.setAttribute('font-size', '14');
    outputTempText.setAttribute('fill', '#ff6666');
    outputTempText.textContent = '100.0°F';
    svg.appendChild(outputTempText);

    const outputRelHumText = document.createElementNS(svgNS, 'text');
    outputRelHumText.setAttribute('id', 'outputRelHumValue');
    outputRelHumText.setAttribute('x', '400');
    outputRelHumText.setAttribute('y', '122');
    outputRelHumText.setAttribute('class', 'label-text');
    outputRelHumText.setAttribute('text-anchor', 'start');
    outputRelHumText.setAttribute('font-size', '14');
    outputRelHumText.setAttribute('fill', '#66ff66');
    outputRelHumText.textContent = '100.0%RH';
    svg.appendChild(outputRelHumText);

    const outputAbsHumText = document.createElementNS(svgNS, 'text');
    outputAbsHumText.setAttribute('id', 'outputAbsHumValue');
    outputAbsHumText.setAttribute('x', '400');
    outputAbsHumText.setAttribute('y', '137');
    outputAbsHumText.setAttribute('class', 'label-text');
    outputAbsHumText.setAttribute('text-anchor', 'start');
    outputAbsHumText.setAttribute('font-size', '14');
    outputAbsHumText.setAttribute('fill', '#66ffff');
    outputAbsHumText.textContent = '100.0g/m³';
    svg.appendChild(outputAbsHumText);

    // Fan on the right side
    const fanCenter = {x: 290, y: 175};
    const fanRadius = 35;

    // Fan housing circle
    const fanCircle = document.createElementNS(svgNS, 'circle');
    fanCircle.setAttribute('cx', String(fanCenter.x));
    fanCircle.setAttribute('cy', String(fanCenter.y));
    fanCircle.setAttribute('r', String(fanRadius));
    fanCircle.setAttribute('fill', 'none');
    fanCircle.setAttribute('stroke', 'var(--border-color)');
    fanCircle.setAttribute('stroke-width', '2');
    svg.appendChild(fanCircle);

    // Fan blades
    for (let i = 0; i < 4; i++) {
        const angle = (i * 90) * Math.PI / 180;
        const blade = document.createElementNS(svgNS, 'ellipse');
        blade.setAttribute('cx', String(fanCenter.x + Math.cos(angle) * 10));
        blade.setAttribute('cy', String(fanCenter.y + Math.sin(angle) * 10));
        blade.setAttribute('rx', '25');
        blade.setAttribute('ry', '8');
        blade.setAttribute('class', 'fan-blade');
        blade.setAttribute('transform', `rotate(${i * 90}, ${fanCenter.x}, ${fanCenter.y})`);
        svg.appendChild(blade);
    }

    // Fan center hub
    const fanHub = document.createElementNS(svgNS, 'circle');
    fanHub.setAttribute('cx', String(fanCenter.x));
    fanHub.setAttribute('cy', String(fanCenter.y));
    fanHub.setAttribute('r', '8');
    fanHub.setAttribute('class', 'fan-blade');
    svg.appendChild(fanHub);

    // Air flow arrows (entering from left)
    const airFlowIn = [
        {x1: 30, y1: 160, x2: 55, y2: 160},
        {x1: 30, y1: 175, x2: 55, y2: 175},
        {x1: 30, y1: 190, x2: 55, y2: 190}
    ];

    airFlowIn.forEach(flow => {
        const arrow = document.createElementNS(svgNS, 'line');
        arrow.setAttribute('x1', String(flow.x1));
        arrow.setAttribute('y1', String(flow.y1));
        arrow.setAttribute('x2', String(flow.x2));
        arrow.setAttribute('y2', String(flow.y2));
        arrow.setAttribute('class', 'air-flow');
        arrow.setAttribute('marker-end', 'url(#arrowhead)');
        svg.appendChild(arrow);
    });

    // Air flow arrows (exiting to right, cooled)
    const airFlowOut = [
        {x1: 345, y1: 160, x2: 370, y2: 160},
        {x1: 345, y1: 175, x2: 370, y2: 175},
        {x1: 345, y1: 190, x2: 370, y2: 190}
    ];

    airFlowOut.forEach(flow => {
        const arrow = document.createElementNS(svgNS, 'line');
        arrow.setAttribute('x1', String(flow.x1));
        arrow.setAttribute('y1', String(flow.y1));
        arrow.setAttribute('x2', String(flow.x2));
        arrow.setAttribute('y2', String(flow.y2));
        arrow.setAttribute('stroke', 'var(--accent-blue)');
        arrow.setAttribute('stroke-width', '2');
        arrow.setAttribute('stroke-dasharray', '5,5');
        arrow.setAttribute('fill', 'none');
        arrow.setAttribute('marker-end', 'url(#arrowhead-blue)');
        svg.appendChild(arrow);
    });

    // Arrowhead marker definitions
    const defs = document.createElementNS(svgNS, 'defs');

    // Green arrowhead
    const markerGreen = document.createElementNS(svgNS, 'marker');
    markerGreen.setAttribute('id', 'arrowhead');
    markerGreen.setAttribute('markerWidth', '10');
    markerGreen.setAttribute('markerHeight', '10');
    markerGreen.setAttribute('refX', '9');
    markerGreen.setAttribute('refY', '3');
    markerGreen.setAttribute('orient', 'auto');
    const polygonGreen = document.createElementNS(svgNS, 'polygon');
    polygonGreen.setAttribute('points', '0 0, 10 3, 0 6');
    polygonGreen.setAttribute('fill', 'var(--accent-green)');
    markerGreen.appendChild(polygonGreen);
    defs.appendChild(markerGreen);

    // Blue arrowhead
    const markerBlue = document.createElementNS(svgNS, 'marker');
    markerBlue.setAttribute('id', 'arrowhead-blue');
    markerBlue.setAttribute('markerWidth', '10');
    markerBlue.setAttribute('markerHeight', '10');
    markerBlue.setAttribute('refX', '9');
    markerBlue.setAttribute('refY', '3');
    markerBlue.setAttribute('orient', 'auto');
    const polygonBlue = document.createElementNS(svgNS, 'polygon');
    polygonBlue.setAttribute('points', '0 0, 10 3, 0 6');
    polygonBlue.setAttribute('fill', 'var(--accent-blue)');
    markerBlue.appendChild(polygonBlue);
    defs.appendChild(markerBlue);

    svg.appendChild(defs);

    // Labels - ALL REMOVED for clarity
}

// Update water level in cooler visualization
// level: 0-100 (percentage)
function updateWaterLevel(level) {
    const waterPoolHeight = 60;
    const actualLevel = Math.max(0, Math.min(100, level)); // Clamp between 0-100
    const waterHeight = (actualLevel / 100) * waterPoolHeight;

    const waterLevelBar = document.getElementById('waterLevelBar');
    const waterLevelLine = document.getElementById('waterLevelLine');

    if (waterLevelBar && waterLevelLine) {
        const newY = 300 - waterHeight;

        // Update water bar
        waterLevelBar.setAttribute('y', String(newY));
        waterLevelBar.setAttribute('height', String(waterHeight));

        // Update level indicator line
        waterLevelLine.setAttribute('y1', String(newY));
        waterLevelLine.setAttribute('y2', String(newY));
    }
}

// Update sensor values in cooler visualization
// sensor: 'ambient', 'inside', or 'output'
// temp: temperature value in °F
// relHumidity: relative humidity value in %
// absHumidity: absolute humidity value in g/m³
function updateSensorValues(sensor, temp, relHumidity, absHumidity) {
    let tempElement, relHumElement, absHumElement;

    switch(sensor) {
        case 'ambient':
            tempElement = document.getElementById('ambientTempValue');
            relHumElement = document.getElementById('ambientRelHumValue');
            absHumElement = document.getElementById('ambientAbsHumValue');
            break;
        case 'inside':
            tempElement = document.getElementById('insideTempValue');
            relHumElement = document.getElementById('insideRelHumValue');
            absHumElement = document.getElementById('insideAbsHumValue');
            break;
        case 'output':
            tempElement = document.getElementById('outputTempValue');
            relHumElement = document.getElementById('outputRelHumValue');
            absHumElement = document.getElementById('outputAbsHumValue');
            break;
    }

    if (tempElement && temp !== null && temp !== undefined) {
        tempElement.textContent = `${temp.toFixed(1)}°F`;
    }

    if (relHumElement && relHumidity !== null && relHumidity !== undefined) {
        relHumElement.textContent = `${relHumidity.toFixed(1)}%RH`;
    }

    if (absHumElement && absHumidity !== null && absHumidity !== undefined) {
        absHumElement.textContent = `${absHumidity.toFixed(1)}g/m³`;
    }
}

// Update water sensor values in cooler visualization
// temp: temperature value in °F
// opacity: water quality opacity value
// other: water quality other value
function updateWaterSensorValues(temp, opacity, other) {
    const tempElement = document.getElementById('waterTempValue');
    const opacityElement = document.getElementById('waterOpacityValue');
    const otherElement = document.getElementById('waterOtherValue');

    if (tempElement && temp !== null && temp !== undefined) {
        tempElement.textContent = `${temp.toFixed(1)}°F`;
    }

    if (opacityElement && opacity !== null && opacity !== undefined) {
        opacityElement.textContent = `${opacity}`;
    }

    if (otherElement && other !== null && other !== undefined) {
        otherElement.textContent = `${other}`;
    }
}

// Calculate absolute humidity from temperature and relative humidity
// temp: temperature in °F
// relHumidity: relative humidity in %
// returns: absolute humidity in g/m³
function calculateAbsoluteHumidity(tempF, relHumidity) {
    if (tempF === null || tempF === undefined || relHumidity === null || relHumidity === undefined) {
        return null;
    }

    // Convert Fahrenheit to Celsius
    const tempC = (tempF - 32) * 5 / 9;

    // Magnus-Tetens formula for saturated vapor pressure (SVP) in hPa
    const svp = 6.112 * Math.exp((17.67 * tempC) / (tempC + 243.5));

    // Calculate absolute humidity in g/m³
    const absHumidity = (relHumidity * svp * 2166.58) / ((tempC + 273.15) * 100);

    return absHumidity;
}

// Calculate percentage change (inverted)
// value1: first value
// value2: second value
// returns: percentage change from value1 to value2 (inverted)
function calculatePercentChange(value1, value2) {
    if (value1 === null || value1 === undefined || value2 === null || value2 === undefined) {
        return null;
    }
    if (value1 === 0) {
        return null; // Avoid division by zero
    }
    return ((value2 - value1) / value1) * 100 * -1;
}

// Setup automatic absolute humidity calculations
function setupAbsoluteHumidityCalculations() {
    // Ambient sensor
    const ambientTempInput = document.getElementById('ambientTemp');
    const ambientRelHumInput = document.getElementById('ambientRelHum');
    const ambientAbsHumInput = document.getElementById('ambientAbsHum');
    const insideTempInput = document.getElementById('insideTemp');
    const outputTempInput = document.getElementById('outputTemp');
    const outputRelHumInput = document.getElementById('outputRelHum');

    // Display elements for percentage changes
    const tempChangeAmbInDisplay = document.getElementById('tempChangeAmbIn');
    const rhChangeAmbInDisplay = document.getElementById('rhChangeAmbIn');
    const ahChangeAmbInDisplay = document.getElementById('ahChangeAmbIn');
    const tempChangeInOutDisplay = document.getElementById('tempChangeInOut');
    const rhChangeInOutDisplay = document.getElementById('rhChangeInOut');
    const ahChangeInOutDisplay = document.getElementById('ahChangeInOut');

    function updateAmbientAbsHum() {
        const temp = parseFloat(ambientTempInput.value);
        const relHum = parseFloat(ambientRelHumInput.value);
        const absHum = calculateAbsoluteHumidity(temp, relHum);

        if (absHum !== null && !isNaN(absHum)) {
            ambientAbsHumInput.value = absHum.toFixed(2);
            // Update SVG display
            updateSensorValues('ambient', temp, relHum, absHum);
        }
    }

    function updateAllPercentageChanges() {
        // Load baseline from localStorage
        let baseline = {};
        try {
            const storedBaseline = localStorage.getItem('sensorBaseline');
            if (storedBaseline) {
                baseline = JSON.parse(storedBaseline);
            }
        } catch (e) {
            console.error('Error loading baseline:', e);
        }

        // Ambient to Inside changes
        const ambientTemp = parseFloat(ambientTempInput.value);
        const insideTemp = parseFloat(insideTempInput.value);
        const ambientRH = parseFloat(ambientRelHumInput.value);
        const insideRH = parseFloat(document.getElementById('insideRelHum').value);
        const ambientAH = parseFloat(ambientAbsHumInput.value);
        const insideAH = parseFloat(document.getElementById('insideAbsHum').value);

        const tempChangeAmbIn = calculatePercentChange(ambientTemp, insideTemp);
        const rhChangeAmbIn = calculatePercentChange(ambientRH, insideRH);
        const ahChangeAmbIn = calculatePercentChange(ambientAH, insideAH);

        updatePercentageField('tempChangeAmbIn', tempChangeAmbIn, baseline.tempChangeAmbIn);
        updatePercentageField('rhChangeAmbIn', rhChangeAmbIn, baseline.rhChangeAmbIn);
        updatePercentageField('ahChangeAmbIn', ahChangeAmbIn, baseline.ahChangeAmbIn);

        // Inside to Output changes
        const outputTemp = parseFloat(outputTempInput.value);
        const outputRH = parseFloat(outputRelHumInput.value);
        const outputAH = parseFloat(document.getElementById('outputAbsHum').value);

        const tempChangeInOut = calculatePercentChange(insideTemp, outputTemp);
        const rhChangeInOut = calculatePercentChange(insideRH, outputRH);
        const ahChangeInOut = calculatePercentChange(insideAH, outputAH);

        updatePercentageField('tempChangeInOut', tempChangeInOut, baseline.tempChangeInOut);
        updatePercentageField('rhChangeInOut', rhChangeInOut, baseline.rhChangeInOut);
        updatePercentageField('ahChangeInOut', ahChangeInOut, baseline.ahChangeInOut);

        // Mirror the same values to the new delta fields (tempChangeInOut2, etc.)
        updatePercentageField('tempChangeInOut2', tempChangeInOut, baseline.tempChangeInOut2);
        updatePercentageField('rhChangeInOut2', rhChangeInOut, baseline.rhChangeInOut2);
        updatePercentageField('ahChangeInOut2', ahChangeInOut, baseline.ahChangeInOut2);
    }

    function updatePercentageField(fieldId, currentValue, storedValue) {
        const currentEl = document.getElementById(fieldId);
        const storedEl = document.getElementById(fieldId + '-stored');
        const diffEl = document.getElementById(fieldId + '-diff');

        // Check if this is a temperature delta field
        const isTempDelta = fieldId.includes('tempChange');

        if (isTempDelta) {
            // For temperature delta fields, show actual temperatures
            // Get the temperature inputs directly
            const ambientTempEl = document.getElementById('ambientTemp');
            const insideTempEl = document.getElementById('insideTemp');

            // Get the temperature to track for each column
            let targetTemp;
            if (fieldId === 'tempChangeAmbIn') {
                // Column 2: Track Ambient Temp (column 1)
                targetTemp = ambientTempEl ? parseFloat(ambientTempEl.value) : NaN;
            } else if (fieldId === 'tempChangeInOut' || fieldId === 'tempChangeInOut2') {
                // Column 4 and Column 6: Track Inside Temp (column 3)
                targetTemp = insideTempEl ? parseFloat(insideTempEl.value) : NaN;
            }

            // Update stored temperature
            if (storedEl) {
                if (storedValue && storedValue !== '--') {
                    storedEl.textContent = storedValue;
                } else {
                    storedEl.textContent = '--';
                }
            }

            // Update current temperature
            if (currentEl) {
                if (targetTemp !== null && !isNaN(targetTemp)) {
                    currentEl.textContent = targetTemp.toFixed(1) + '°F';
                } else {
                    currentEl.textContent = '--';
                }
            }

            // Calculate and update percentage difference
            if (diffEl) {
                if (storedValue && storedValue !== '--' && targetTemp !== null && !isNaN(targetTemp)) {
                    const storedNum = parseFloat(storedValue.replace('°F', ''));
                    if (storedNum !== 0) {
                        const percentDiff = ((targetTemp - storedNum) / storedNum) * 100;
                        diffEl.textContent = (percentDiff >= 0 ? '+' : '') + percentDiff.toFixed(1) + '%';
                    } else {
                        diffEl.textContent = '--';
                    }
                } else {
                    diffEl.textContent = '--';
                }
            }
        } else {
            // For RH and AH delta fields, show percentages as before
            // Update current value
            if (currentEl) {
                currentEl.textContent = (currentValue !== null && !isNaN(currentValue))
                    ? currentValue.toFixed(1) + '%' : '--';
            }

            // Update stored value
            if (storedEl) {
                if (storedValue && storedValue !== '--') {
                    storedEl.textContent = storedValue;
                } else {
                    storedEl.textContent = '--';
                }
            }

            // Calculate and update difference
            if (diffEl) {
                if (storedValue && storedValue !== '--' && currentValue !== null && !isNaN(currentValue)) {
                    const storedNum = parseFloat(storedValue.replace('%', ''));
                    const diff = currentValue - storedNum;
                    diffEl.textContent = (diff >= 0 ? '+' : '') + diff.toFixed(1) + '%';
                } else {
                    diffEl.textContent = '--';
                }
            }
        }
    }

    if (ambientTempInput && ambientRelHumInput) {
        ambientTempInput.addEventListener('input', () => {
            updateAmbientAbsHum();
            updateAllPercentageChanges();
        });
        ambientRelHumInput.addEventListener('input', () => {
            updateAmbientAbsHum();
            updateAllPercentageChanges();
        });
    }

    if (ambientAbsHumInput) {
        ambientAbsHumInput.addEventListener('input', updateAllPercentageChanges);
    }

    // Inside sensor
    const insideRelHumInput = document.getElementById('insideRelHum');
    const insideAbsHumInput = document.getElementById('insideAbsHum');

    function updateInsideAbsHum() {
        const temp = parseFloat(insideTempInput.value);
        const relHum = parseFloat(insideRelHumInput.value);
        const absHum = calculateAbsoluteHumidity(temp, relHum);

        if (absHum !== null && !isNaN(absHum)) {
            insideAbsHumInput.value = absHum.toFixed(2);
            // Update SVG display
            updateSensorValues('inside', temp, relHum, absHum);
        }
    }

    if (insideTempInput && insideRelHumInput) {
        insideTempInput.addEventListener('input', () => {
            updateInsideAbsHum();
            updateAllPercentageChanges();
        });
        insideRelHumInput.addEventListener('input', () => {
            updateInsideAbsHum();
            updateAllPercentageChanges();
        });
    }

    if (insideAbsHumInput) {
        insideAbsHumInput.addEventListener('input', updateAllPercentageChanges);
    }

    // Output sensor
    const outputAbsHumInput = document.getElementById('outputAbsHum');

    function updateOutputAbsHum() {
        const temp = parseFloat(outputTempInput.value);
        const relHum = parseFloat(outputRelHumInput.value);
        const absHum = calculateAbsoluteHumidity(temp, relHum);

        if (absHum !== null && !isNaN(absHum)) {
            outputAbsHumInput.value = absHum.toFixed(2);
            // Update SVG display
            updateSensorValues('output', temp, relHum, absHum);
        }
    }

    if (outputTempInput && outputRelHumInput) {
        outputTempInput.addEventListener('input', () => {
            updateOutputAbsHum();
            updateAllPercentageChanges();
        });
        outputRelHumInput.addEventListener('input', () => {
            updateOutputAbsHum();
            updateAllPercentageChanges();
        });
    }

    if (outputAbsHumInput) {
        outputAbsHumInput.addEventListener('input', updateAllPercentageChanges);
    }

    // Initialize all percentage changes on page load
    updateAllPercentageChanges();
}

// Setup reset button
function setupResetButton() {
    const resetButton = document.getElementById('resetButton');

    if (resetButton) {
        resetButton.addEventListener('click', () => {
            // Reset all sensor input fields to 0
            const inputIds = [
                'ambientTemp', 'ambientRelHum', 'ambientAbsHum',
                'insideTemp', 'insideRelHum', 'insideAbsHum',
                'outputTemp', 'outputRelHum', 'outputAbsHum',
                'waterTemp', 'waterOpacity', 'waterOther'
            ];

            inputIds.forEach(id => {
                const input = document.getElementById(id);
                if (input) {
                    input.value = '0';
                    // Trigger input event to update calculations
                    input.dispatchEvent(new Event('input'));
                }
            });

            console.log('All sensor values reset to 0');
        });
    }
}

// Setup baseline button
function setupBaselineButton() {
    const baselineButton = document.getElementById('baselineButton');

    if (baselineButton) {
        baselineButton.addEventListener('click', () => {
            // Capture snapshot of all current percentage values
            const percentageIds = [
                'rhChangeAmbIn', 'ahChangeAmbIn',
                'rhChangeInOut', 'ahChangeInOut',
                'rhChangeInOut2', 'ahChangeInOut2'
            ];

            const baseline = {};
            percentageIds.forEach(id => {
                const element = document.getElementById(id);
                if (element) {
                    baseline[id] = element.textContent;
                }
            });

            // Capture temperature values for temperature delta fields
            const ambientTemp = parseFloat(document.getElementById('ambientTemp').value);
            const insideTemp = parseFloat(document.getElementById('insideTemp').value);

            // Column 2: Save Ambient Temp
            if (!isNaN(ambientTemp)) {
                baseline.tempChangeAmbIn = ambientTemp.toFixed(1) + '°F';
            }
            // Column 4 and Column 6: Save Inside Temp
            if (!isNaN(insideTemp)) {
                baseline.tempChangeInOut = insideTemp.toFixed(1) + '°F';
                baseline.tempChangeInOut2 = insideTemp.toFixed(1) + '°F';
            }

            // Store baseline in localStorage
            localStorage.setItem('sensorBaseline', JSON.stringify(baseline));

            console.log('Baseline snapshot captured:', baseline);

            // Trigger refresh of percentage fields to show updated baseline
            if (typeof setupAbsoluteHumidityCalculations !== 'undefined') {
                // Get the input elements
                const ambientTempInput = document.getElementById('ambientTemp');
                if (ambientTempInput) {
                    // Trigger a recalculation by dispatching an input event
                    ambientTempInput.dispatchEvent(new Event('input'));
                }
            }

            // Visual feedback - briefly change button text
            const originalText = baselineButton.textContent;
            baselineButton.textContent = 'Baseline Set!';
            baselineButton.style.backgroundColor = '#28a745';

            setTimeout(() => {
                baselineButton.textContent = originalText;
                baselineButton.style.backgroundColor = '';
            }, 2000);
        });
    }
}
