#include <WiFi.h>
#include <ESPAsyncWebServer.h>
#include <LittleFS.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <Adafruit_AHTX0.h>

// WiFi credentials
const char* ssid = "Yucon";
const char* password = "alpacasrule";

// Web server
AsyncWebServer server(80);
AsyncWebSocket ws("/ws");

// Sensor
Adafruit_AHTX0 aht;

// Temperature and humidity readings
float temperature = 0.0;
float humidity = 0.0;

// Configuration
struct Config {
    float tempThresholdLow = 2.0;     // °C
    float tempThresholdHigh = 8.0;    // °C
    String deviceName = "Cooler_Monitor_01";
} config;

// Timing
unsigned long lastSensorRead = 0;
const unsigned long sensorInterval = 5000;  // 5 seconds

void setup() {
    Serial.begin(115200);
    delay(1000);
    Serial.println("\n\nCooler Monitor Starting...");

    // Initialize I2C
    Wire.begin();

    // Initialize AHT sensor
    if (!aht.begin()) {
        Serial.println("Failed to initialize AHT sensor!");
    } else {
        Serial.println("AHT sensor initialized");
    }

    // Initialize LittleFS
    if (!LittleFS.begin(true)) {
        Serial.println("LittleFS Mount Failed");
        return;
    }
    Serial.println("LittleFS mounted");

    // Load configuration
    loadConfig();

    // Connect to WiFi
    WiFi.begin(ssid, password);
    Serial.print("Connecting to WiFi");
    while (WiFi.status() != WL_CONNECTED) {
        delay(500);
        Serial.print(".");
    }
    Serial.println("\nWiFi connected");
    Serial.print("IP address: ");
    Serial.println(WiFi.localIP());

    // Setup WebSocket
    ws.onEvent(onWebSocketEvent);
    server.addHandler(&ws);

    // Serve static files
    server.serveStatic("/", LittleFS, "/").setDefaultFile("index.html");

    // API endpoints
    server.on("/api/data", HTTP_GET, [](AsyncWebServerRequest *request){
        String json = getCurrentData();
        request->send(200, "application/json", json);
    });

    server.on("/api/config", HTTP_GET, [](AsyncWebServerRequest *request){
        String json = getConfigJson();
        request->send(200, "application/json", json);
    });

    server.on("/api/config", HTTP_POST, [](AsyncWebServerRequest *request){}, NULL,
        [](AsyncWebServerRequest *request, uint8_t *data, size_t len, size_t index, size_t total){
            String body = String((char*)data).substring(0, len);
            if (updateConfig(body)) {
                request->send(200, "application/json", "{\"status\":\"success\"}");
            } else {
                request->send(400, "application/json", "{\"status\":\"error\"}");
            }
        }
    );

    server.begin();
    Serial.println("HTTP server started");
}

void loop() {
    unsigned long currentMillis = millis();

    // Read sensors periodically
    if (currentMillis - lastSensorRead >= sensorInterval) {
        lastSensorRead = currentMillis;
        readSensors();
        broadcastData();
    }

    ws.cleanupClients();
}

void readSensors() {
    // Use test values instead of actual sensor readings
    // Simulate temperature varying between 3.0°C and 7.0°C
    static float testTemp = 5.0;
    static float tempDirection = 0.1;

    testTemp += tempDirection;
    if (testTemp >= 7.0 || testTemp <= 3.0) {
        tempDirection = -tempDirection;
    }

    temperature = testTemp;

    // Simulate humidity varying between 60% and 80%
    static float testHumidity = 70.0;
    static float humidityDirection = 0.5;

    testHumidity += humidityDirection;
    if (testHumidity >= 80.0 || testHumidity <= 60.0) {
        humidityDirection = -humidityDirection;
    }

    humidity = testHumidity;

    Serial.printf("Test Values - Temp: %.2f°C, Humidity: %.2f%%\n", temperature, humidity);
}

String getCurrentData() {
    JsonDocument doc;
    doc["temperature"] = temperature;
    doc["humidity"] = humidity;
    doc["deviceName"] = config.deviceName;
    doc["tempThresholdLow"] = config.tempThresholdLow;
    doc["tempThresholdHigh"] = config.tempThresholdHigh;
    doc["timestamp"] = millis();

    String output;
    serializeJson(doc, output);
    return output;
}

String getConfigJson() {
    JsonDocument doc;
    doc["deviceName"] = config.deviceName;
    doc["tempThresholdLow"] = config.tempThresholdLow;
    doc["tempThresholdHigh"] = config.tempThresholdHigh;

    String output;
    serializeJson(doc, output);
    return output;
}

bool updateConfig(String jsonBody) {
    JsonDocument doc;
    DeserializationError error = deserializeJson(doc, jsonBody);

    if (error) {
        Serial.println("Failed to parse config JSON");
        return false;
    }

    if (doc.containsKey("deviceName")) {
        config.deviceName = doc["deviceName"].as<String>();
    }
    if (doc.containsKey("tempThresholdLow")) {
        config.tempThresholdLow = doc["tempThresholdLow"];
    }
    if (doc.containsKey("tempThresholdHigh")) {
        config.tempThresholdHigh = doc["tempThresholdHigh"];
    }

    saveConfig();
    return true;
}

void loadConfig() {
    if (!LittleFS.exists("/config.json")) {
        Serial.println("Config file not found, using defaults");
        saveConfig();
        return;
    }

    File file = LittleFS.open("/config.json", "r");
    if (!file) {
        Serial.println("Failed to open config file");
        return;
    }

    JsonDocument doc;
    DeserializationError error = deserializeJson(doc, file);
    file.close();

    if (error) {
        Serial.println("Failed to parse config file");
        return;
    }

    config.deviceName = doc["deviceName"] | "Cooler_Monitor_01";
    config.tempThresholdLow = doc["tempThresholdLow"] | 2.0;
    config.tempThresholdHigh = doc["tempThresholdHigh"] | 8.0;

    Serial.println("Config loaded");
}

void saveConfig() {
    File file = LittleFS.open("/config.json", "w");
    if (!file) {
        Serial.println("Failed to open config file for writing");
        return;
    }

    JsonDocument doc;
    doc["deviceName"] = config.deviceName;
    doc["tempThresholdLow"] = config.tempThresholdLow;
    doc["tempThresholdHigh"] = config.tempThresholdHigh;

    serializeJson(doc, file);
    file.close();
    Serial.println("Config saved");
}

void broadcastData() {
    String json = getCurrentData();
    ws.textAll(json);
}

void onWebSocketEvent(AsyncWebSocket *server, AsyncWebSocketClient *client,
                      AwsEventType type, void *arg, uint8_t *data, size_t len) {
    if (type == WS_EVT_CONNECT) {
        Serial.printf("WebSocket client #%u connected\n", client->id());
        // Send current data to newly connected client
        client->text(getCurrentData());
    } else if (type == WS_EVT_DISCONNECT) {
        Serial.printf("WebSocket client #%u disconnected\n", client->id());
    }
}
