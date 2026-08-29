/*
 * NEO Wearable — ESP32-S3 MVP Firmware
 * ------------------------------------
 * - I2S MEMS mic capture
 * - Simple energy-based VAD
 * - Local circular buffer
 * - Privacy switch (hardware cut)
 * - Wi-Fi upload of PCM chunks to TypeScript backend
 * - Status LED + action button
 *
 * Hardware (recommended first prototype):
 *   ESP32-S3-DevKitC-1
 *   INMP441 or SPH0645 / ICS-43434 I2S MEMS mic
 *   Physical SPST switch for privacy
 *   Optional: microSD, battery fuel gauge, vibration
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <driver/i2s.h>
#include <ArduinoJson.h>
#include "config.h"

// ============ STATE MACHINE ============
enum NeoState {
  STATE_DEEP_SLEEP,
  STATE_LISTENING,
  STATE_CAPTURING,
  STATE_SYNCING,
  STATE_PRIVACY
};

NeoState currentState = STATE_LISTENING;
bool privacyMode = false;
bool wifiConnected = false;
unsigned long lastUpload = 0;
unsigned long lastVadCheck = 0;

// Simple circular PCM buffer (16 kHz mono 16-bit)
const size_t BUFFER_SAMPLES = SAMPLE_RATE * MAX_BUFFER_SECONDS;
int16_t *pcmBuffer = nullptr;
size_t writeIdx = 0;
size_t samplesSinceLastUpload = 0;
bool speechActive = false;

// ============ I2S SETUP ============
void setupI2S() {
  i2s_config_t i2s_config = {
    .mode = (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_RX),
    .sample_rate = SAMPLE_RATE,
    .bits_per_sample = I2S_BITS_PER_SAMPLE_16BIT,
    .channel_format = I2S_CHANNEL_FMT_ONLY_LEFT,
    .communication_format = I2S_COMM_FORMAT_STAND_I2S,
    .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
    .dma_buf_count = 8,
    .dma_buf_len = 256,
    .use_apll = false,
    .tx_desc_auto_clear = false,
    .fixed_mclk = 0
  };

  i2s_pin_config_t pin_config = {
    .bck_io_num = I2S_BCK_PIN,
    .ws_io_num = I2S_WS_PIN,
    .data_out_num = I2S_PIN_NO_CHANGE,
    .data_in_num = I2S_SD_PIN
  };

  i2s_driver_install(I2S_NUM_0, &i2s_config, 0, NULL);
  i2s_set_pin(I2S_NUM_0, &pin_config);
  i2s_zero_dma_buffer(I2S_NUM_0);
}

// ============ SIMPLE ENERGY VAD ============
bool detectSpeech(const int16_t *samples, size_t count) {
  long sum = 0;
  for (size_t i = 0; i < count; i++) {
    sum += abs(samples[i]);
  }
  long avg = sum / (long)count;
  return avg > VAD_ENERGY_THRESHOLD;
}

// ============ WIFI ============
void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) {
    wifiConnected = true;
    return;
  }
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting WiFi");
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  wifiConnected = (WiFi.status() == WL_CONNECTED);
  if (wifiConnected) {
    Serial.println("\nWiFi OK: " + WiFi.localIP().toString());
  } else {
    Serial.println("\nWiFi FAILED");
  }
}

// ============ UPLOAD CHUNK ============
bool uploadChunk(const int16_t *data, size_t samples) {
  if (!wifiConnected) return false;

  HTTPClient http;
  String url = String("http://") + BACKEND_HOST + ":" + BACKEND_PORT + "/api/audio/upload";
  http.begin(url);
  http.addHeader("Content-Type", "application/octet-stream");
  http.addHeader("X-Device-Id", DEVICE_ID);
  http.addHeader("X-Sample-Rate", String(SAMPLE_RATE));
  http.addHeader("X-Channels", "1");
  http.addHeader("X-Bits", "16");
  http.addHeader("X-Timestamp", String(millis()));

  size_t byteLen = samples * sizeof(int16_t);
  int code = http.POST((uint8_t *)data, byteLen);
  bool ok = (code == 200 || code == 201);
  if (!ok) {
    Serial.printf("Upload failed: %d\n", code);
  } else {
    Serial.printf("Uploaded %u samples\n", samples);
  }
  http.end();
  return ok;
}

// ============ PRIVACY SWITCH ============
void updatePrivacy() {
  bool switchOn = digitalRead(PRIVACY_SWITCH_PIN) == HIGH;
  if (switchOn != privacyMode) {
    privacyMode = switchOn;
    if (privacyMode) {
      currentState = STATE_PRIVACY;
      digitalWrite(RECORDING_LED_PIN, LOW);
      digitalWrite(STATUS_LED_PIN, HIGH); // solid = privacy
      Serial.println("PRIVACY MODE ON — mic disabled");
      i2s_stop(I2S_NUM_0);
    } else {
      currentState = STATE_LISTENING;
      digitalWrite(STATUS_LED_PIN, LOW);
      i2s_start(I2S_NUM_0);
      Serial.println("PRIVACY MODE OFF — listening");
    }
  }
}

// ============ SETUP ============
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n=== NEO Wearable MVP ===");

  pinMode(PRIVACY_SWITCH_PIN, INPUT_PULLUP);
  pinMode(ACTION_BUTTON_PIN, INPUT_PULLUP);
  pinMode(STATUS_LED_PIN, OUTPUT);
  pinMode(RECORDING_LED_PIN, OUTPUT);
  digitalWrite(STATUS_LED_PIN, LOW);
  digitalWrite(RECORDING_LED_PIN, LOW);

  // Allocate PSRAM buffer if available
  if (psramFound()) {
    pcmBuffer = (int16_t *)ps_malloc(BUFFER_SAMPLES * sizeof(int16_t));
    Serial.println("PSRAM buffer allocated");
  } else {
    pcmBuffer = (int16_t *)malloc(BUFFER_SAMPLES * sizeof(int16_t));
    Serial.println("Internal RAM buffer (limited)");
  }
  if (!pcmBuffer) {
    Serial.println("FATAL: buffer alloc failed");
    while (1) delay(1000);
  }
  memset(pcmBuffer, 0, BUFFER_SAMPLES * sizeof(int16_t));

  setupI2S();
  connectWiFi();

  // Heartbeat to backend
  HTTPClient http;
  String url = String("http://") + BACKEND_HOST + ":" + BACKEND_PORT + "/api/device/register";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  String body = "{\"deviceId\":\"" + String(DEVICE_ID) + "\",\"fw\":\"0.1.0-mvp\"}";
  http.POST(body);
  http.end();

  Serial.println("NEO ready — listening");
}

// ============ LOOP ============
void loop() {
  updatePrivacy();

  if (privacyMode) {
    delay(200);
    return;
  }

  // Read a block of samples
  const size_t block = 512;
  int16_t samples[block];
  size_t bytesRead = 0;
  i2s_read(I2S_NUM_0, samples, block * sizeof(int16_t), &bytesRead, portMAX_DELAY);
  size_t nSamples = bytesRead / sizeof(int16_t);

  // Write into circular buffer
  for (size_t i = 0; i < nSamples; i++) {
    pcmBuffer[writeIdx] = samples[i];
    writeIdx = (writeIdx + 1) % BUFFER_SAMPLES;
  }
  samplesSinceLastUpload += nSamples;

  // Simple VAD
  speechActive = detectSpeech(samples, nSamples);
  digitalWrite(RECORDING_LED_PIN, speechActive ? HIGH : LOW);

  if (speechActive) {
    currentState = STATE_CAPTURING;
  } else if (currentState == STATE_CAPTURING) {
    // end of utterance — force upload soon
    currentState = STATE_LISTENING;
  }

  // Periodic or speech-triggered upload
  unsigned long now = millis();
  if ((now - lastUpload > UPLOAD_INTERVAL_MS) ||
      (speechActive && samplesSinceLastUpload > SAMPLE_RATE * CHUNK_SECONDS)) {

    if (samplesSinceLastUpload > 0 && wifiConnected) {
      // Take the last N samples for upload (simple; production uses better chunking)
      size_t toSend = min(samplesSinceLastUpload, (size_t)(SAMPLE_RATE * CHUNK_SECONDS));
      size_t start = (writeIdx + BUFFER_SAMPLES - toSend) % BUFFER_SAMPLES;

      // Linearize for upload
      static int16_t uploadBuf[SAMPLE_RATE * CHUNK_SECONDS + 64];
      for (size_t i = 0; i < toSend; i++) {
        uploadBuf[i] = pcmBuffer[(start + i) % BUFFER_SAMPLES];
      }

      currentState = STATE_SYNCING;
      bool ok = uploadChunk(uploadBuf, toSend);
      if (ok) {
        samplesSinceLastUpload = 0;
      }
      lastUpload = now;
      currentState = speechActive ? STATE_CAPTURING : STATE_LISTENING;
    }
  }

  // Reconnect WiFi if needed
  if (WiFi.status() != WL_CONNECTED) {
    wifiConnected = false;
    connectWiFi();
  }

  delay(10);
}