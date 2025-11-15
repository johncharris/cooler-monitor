# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ESP32-C3 based temperature and humidity monitoring system for refrigeration units. The system uses an AHT20/AHT21 sensor for monitoring and provides a responsive web interface with real-time WebSocket updates.

## Development Commands

### Building and Uploading Firmware
```bash
cd firmware
pio run --target upload          # Build and upload firmware to ESP32
pio run --target buildfs          # Build filesystem image from data/ folder
pio run --target uploadfs         # Upload filesystem (web files) to LittleFS
pio device monitor                # Monitor serial output (115200 baud)
```

### File Structure
```
firmware/
├── src/cooler_monitor.ino       # Main ESP32 firmware
├── data/                         # Web files (uploaded to LittleFS)
│   ├── index.html               # Main dashboard
│   ├── config.html              # Settings page
│   ├── app.js                   # Dashboard JavaScript
│   ├── config.js                # Settings JavaScript
│   ├── theme.js                 # Theme toggle
│   └── styles.css               # Global styles
└── platformio.ini               # PlatformIO configuration

frontend/                         # Development copies of web files
```

## Architecture

### Firmware (ESP32-C3)
- **Platform**: ESP32-C3 with Arduino framework
- **Sensor**: AHT20/AHT21 over I2C for temperature/humidity
- **Web Server**: ESPAsyncWebServer on port 80
- **WebSocket**: Real-time updates at `/ws` endpoint
- **Filesystem**: LittleFS stores web files and config.json
- **Configuration**: Persisted to `/config.json` on LittleFS

### Configuration Management
- **Default Config**: 2.0°C low threshold, 8.0°C high threshold, "Cooler_Monitor_01" device name
- **Storage**: `config.json` in LittleFS, loaded at startup
- **Structure**: `Config` struct in firmware with `deviceName`, `tempThresholdLow`, `tempThresholdHigh`

### Web Interface
- **Two Pages**: `index.html` (dashboard) and `config.html` (settings)
- **WebSocket Client**: Auto-reconnects every 5 seconds on disconnect
- **Data Updates**: Pushed from ESP32 every 5 seconds (configurable via `sensorInterval`)
- **Visualization**: SVG-based evaporative cooler cross-section with sensor displays
- **Theme**: Dark/light mode toggle stored in localStorage

### API Endpoints
- `GET /api/data` - Current sensor readings and config
- `GET /api/config` - Current configuration
- `POST /api/config` - Update configuration (JSON body)
- `WS /ws` - WebSocket for real-time updates

### Sensor Reading
- **Current Mode**: Test mode with simulated values (lines 116-141 in cooler_monitor.ino)
- **Test Values**: Temperature varies 3.0-7.0°C, humidity varies 60-80%
- **Production**: Uncomment AHT sensor read code and remove test simulation
- **Interval**: 5000ms (5 seconds) - adjustable via `sensorInterval`

## Important Notes

### WiFi Credentials
WiFi credentials are hardcoded in `firmware/src/cooler_monitor.ino:9-10`. Update these before uploading:
```cpp
const char* ssid = "YourSSID";
const char* password = "YourPassword";
```

### Web File Deployment
- Development files in `frontend/` are NOT used at runtime
- Production files in `firmware/data/` are uploaded to ESP32's LittleFS
- After editing web files, must run `pio run --target uploadfs`

### Temperature Units
- Firmware uses Celsius internally
- Web interface displays can be modified for Fahrenheit

### Board Configuration
- Target board: `esp32-c3-devkitm-1`
- 2.4GHz WiFi only (ESP32-C3 limitation)
- I2C default pins for AHT sensor

## Common Development Patterns

### Adding New Sensor Endpoints
1. Add data to `getCurrentData()` JSON response
2. Update WebSocket broadcast in `broadcastData()`
3. Update web UI to parse and display new data

### Modifying Thresholds
- Default values in `Config` struct (line 24-28)
- Runtime changes via `/api/config` POST
- Persisted to `/config.json` automatically

### Debugging
- Serial output at 115200 baud shows WiFi status, IP address, sensor readings, WebSocket events
- Use `pio device monitor` to view serial output
