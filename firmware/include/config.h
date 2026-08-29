#pragma once

// ============ USER CONFIG ============
// Change these before flashing
#define WIFI_SSID       "YOUR_WIFI_SSID"
#define WIFI_PASSWORD   "YOUR_WIFI_PASSWORD"
#define BACKEND_HOST    "192.168.1.100"   // IP of the machine running the TypeScript backend
#define BACKEND_PORT    3000
#define DEVICE_ID       "neo-proto-001"

// Audio
#define SAMPLE_RATE     16000
#define BITS_PER_SAMPLE 16
#define CHANNELS        1
#define I2S_BCK_PIN     17
#define I2S_WS_PIN      18
#define I2S_SD_PIN      8

// Privacy & UI
#define PRIVACY_SWITCH_PIN  4     // Physical switch (HIGH = privacy ON = mic off)
#define ACTION_BUTTON_PIN   5
#define STATUS_LED_PIN      2
#define RECORDING_LED_PIN   15

// Power / buffering
#define VAD_ENERGY_THRESHOLD  800   // simple energy VAD (tune per mic)
#define CHUNK_SECONDS         4
#define MAX_BUFFER_SECONDS    60
#define UPLOAD_INTERVAL_MS    8000

// Storage
#define USE_SD_CARD           0     // set 1 if you wire microSD
#define SD_CS_PIN             10