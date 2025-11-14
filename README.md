# Cooler Monitor

ESP32-C3 based temperature and humidity monitoring system for refrigeration units, coolers, or cold storage areas.

## Features

- **Real-time Monitoring**: Continuous temperature and humidity monitoring using AHT20/AHT21 sensor
- **Web Interface**: Responsive web dashboard accessible from any device on the network
- **Configurable Alerts**: Set custom temperature thresholds for low and high alerts
- **WebSocket Updates**: Real-time data updates without page refresh
- **Dark/Light Theme**: Toggle between dark and light display modes
- **Settings Page**: Easy configuration of device name and temperature thresholds
- **Mobile Friendly**: Optimized for both desktop and mobile viewing

## Hardware Requirements

- ESP32-C3 Development Board (e.g., ESP32-C3-DevKitM-1)
- AHT20 or AHT21 Temperature/Humidity Sensor
- I2C connection (SDA, SCL)
- Power supply (USB or external)

## Default Configuration

- **Temperature Low Threshold**: 2.0°C (alerts if temperature drops below)
- **Temperature High Threshold**: 8.0°C (alerts if temperature rises above)
- **Sensor Read Interval**: 5 seconds
- **Device Name**: Cooler_Monitor_01

## Project Structure

```
Cooler_Monitor/
├── firmware/              # ESP32 firmware
│   ├── src/
│   │   └── cooler_monitor.ino
│   ├── data/              # Web interface files (uploaded to LittleFS)
│   │   ├── index.html
│   │   ├── config.html
│   │   ├── styles.css
│   │   ├── app.js
│   │   ├── config.js
│   │   └── theme.js
│   ├── platformio.ini
│   └── .gitignore
├── frontend/              # Development copies of web files
└── README.md
```

## Setup Instructions

### 1. Configure WiFi Credentials

Edit `firmware/src/cooler_monitor.ino` and update:

```cpp
const char* ssid = "YourSSID";
const char* password = "YourPassword";
```

### 2. Build and Upload Firmware

```bash
cd firmware
pio run --target upload
```

### 3. Build and Upload Filesystem (Web Files)

```bash
pio run --target buildfs
pio run --target uploadfs
```

### 4. Monitor Serial Output

```bash
pio device monitor
```

The serial monitor will display:
- WiFi connection status
- IP address assigned to the device
- Sensor readings
- Connection events

## Usage

### Accessing the Web Interface

1. Note the IP address from serial monitor output
2. Open a web browser and navigate to: `http://<IP-ADDRESS>/`
3. The main dashboard will display current temperature and humidity

### Configuring Settings

1. Click the "⚙️ Settings" link in the footer
2. Modify:
   - Device Name
   - Low Temperature Threshold
   - High Temperature Threshold
3. Click "Save Settings"
4. Settings are persisted to flash memory

### Temperature Status

The display shows different status colors:
- **Green**: Temperature within normal range
- **Blue**: Temperature below low threshold
- **Red**: Temperature above high threshold

## API Endpoints

### GET /api/data
Returns current sensor data:
```json
{
  "temperature": 5.2,
  "humidity": 65.4,
  "deviceName": "Cooler_Monitor_01",
  "tempThresholdLow": 2.0,
  "tempThresholdHigh": 8.0,
  "timestamp": 123456789
}
```

### GET /api/config
Returns current configuration:
```json
{
  "deviceName": "Cooler_Monitor_01",
  "tempThresholdLow": 2.0,
  "tempThresholdHigh": 8.0
}
```

### POST /api/config
Updates configuration (JSON body):
```json
{
  "deviceName": "Cooler_Monitor_01",
  "tempThresholdLow": 2.0,
  "tempThresholdHigh": 8.0
}
```

## WebSocket Connection

Real-time updates are pushed via WebSocket at `/ws`. The client automatically reconnects if the connection is lost.

## Dependencies

- Arduino Framework for ESP32
- Adafruit AHTX0 Library (v2.0.5)
- ArduinoJson (v6.21.5)
- ESPAsyncWebServer (v3.6.0)
- AsyncTCP (v3.2.14)
- LittleFS (for filesystem)

## Customization

### Changing Sensor Read Interval

Edit in `cooler_monitor.ino`:
```cpp
const unsigned long sensorInterval = 5000;  // milliseconds
```

### Modifying Default Thresholds

Edit in `cooler_monitor.ino`:
```cpp
struct Config {
    float tempThresholdLow = 2.0;
    float tempThresholdHigh = 8.0;
    String deviceName = "Cooler_Monitor_01";
} config;
```

### Styling

Edit `firmware/data/styles.css` to customize colors, fonts, and layout.

## Troubleshooting

### Can't Connect to WiFi
- Verify SSID and password are correct
- Check WiFi network is 2.4GHz (ESP32-C3 doesn't support 5GHz)
- Monitor serial output for connection errors

### Sensor Reads NaN or 0
- Check I2C connections (SDA, SCL)
- Verify sensor is AHT20 or AHT21
- Check sensor power supply (3.3V)

### Web Interface Not Loading
- Verify filesystem was uploaded (`pio run --target uploadfs`)
- Check serial monitor for IP address
- Try clearing browser cache

## License

This project is provided as-is for personal and commercial use.

## Support

For issues or questions, check the serial monitor output for debugging information.
