# NEO — Personal AI Memory OS (MVP)

**Your external memory.**  
ESP32-S3 wearable + TypeScript backend + React dashboard + OpenRouter `stealth/ox-alpha`.

This is a **fully working MVP** that implements the core loop from the product vision:

1. Wearable captures speech (I2S MEMS + simple energy VAD)
2. Privacy switch physically disables the microphone
3. Audio chunks upload over Wi-Fi to the backend
4. Backend stores raw PCM + creates conversation records
5. You can inject real transcripts; Ox Alpha extracts summary / topics / tasks / commitments
6. Dashboard lets you browse the timeline, search, and **Ask NEO** with grounded answers

---

## 1. Security — DO THIS FIRST

You pasted a live OpenRouter key in the chat.  
**Rotate it now** on https://openrouter.ai/keys.

Then create:

```bash
cd backend
cp .env.example .env
# edit .env and put your NEW key
```

`.env`:
```
PORT=3000
OPENROUTER_API_KEY=sk-or-v1-YOUR_NEW_KEY
OPENROUTER_MODEL=stealth/ox-alpha
HOST=0.0.0.0
DATA_DIR=./data
```

---

## 2. Backend (TypeScript)

```bash
cd backend
npm install
npm run dev
```

Health check: http://localhost:3000/health

API surface:
- `POST /api/audio/upload` — ESP32 raw PCM
- `POST /api/device/register`
- `GET  /api/memory/conversations`
- `POST /api/memory/conversations/manual` — paste transcript → Ox Alpha
- `POST /api/memory/ask` — grounded Q&A
- `GET  /api/memory/digest/today`
- `GET  /api/memory/search?q=...`

---

## 3. Dashboard

```bash
cd dashboard
npm install
npm run dev
```

Open http://localhost:5173

- **Home** — daily digest
- **Timeline** — chronological memories
- **Ask NEO** — chat grounded in memory
- **Inject Memory** — paste a conversation; Ox Alpha structures it
- **Device** — list of registered ESP32s

---

## 4. ESP32-S3 Firmware

### Hardware (MVP-1 BOM)

| Component              | Purpose              | Example / Notes                  | Est. cost |
|------------------------|----------------------|----------------------------------|-----------|
| ESP32-S3-DevKitC-1     | Main MCU + Wi-Fi     | 8 MB PSRAM recommended           | $5–8      |
| I2S MEMS mic           | Audio capture        | INMP441 / SPH0645 / ICS-43434    | $2–5      |
| Privacy switch         | Hardware mic cut     | SPST or slide switch             | $0.5      |
| Status + Recording LEDs| Visual feedback      | Any 3 mm LED + resistor          | $0.3      |
| LiPo 1000–2000 mAh     | Battery              | With protection circuit          | $4–8      |
| USB-C charger IC       | Charging             | TP4056 module or BQ24072         | $1–3      |
| (optional) microSD     | Offline buffer       | High-endurance card              | $3        |
| Enclosure              | Wearable             | 3D-printed pendant / clip        | —         |

**Pin map (default in `config.h`):**

| Signal        | GPIO |
|---------------|------|
| I2S BCK       | 17   |
| I2S WS        | 18   |
| I2S SD (data) | 8    |
| Privacy switch| 4    |
| Action button | 5    |
| Status LED    | 2    |
| Recording LED | 15   |

### Flash

1. Install PlatformIO
2. Edit `firmware/include/config.h`:
   - `WIFI_SSID` / `WIFI_PASSWORD`
   - `BACKEND_HOST` = IP of the machine running the backend (same LAN)
3. Build & upload:

```bash
cd firmware
pio run -t upload
pio device monitor
```

The device will:
- Register with `/api/device/register`
- Capture audio when energy VAD triggers
- Upload 4-second PCM chunks to `/api/audio/upload`
- Respect the privacy switch (mic + LED state)

---

## 5. End-to-end test without hardware

1. Start backend + dashboard
2. Go to **Inject Memory** and paste:

```
Harsha: We need to decide on the Playwright framework for the new test suite.
Ravi: I recommend Page Object Model plus visual regression checks.
Harsha: Agreed. I'll send the API document tomorrow morning.
Ravi: Also follow up with the release manager about the freeze date.
```

3. Ox Alpha returns structured JSON → stored as a conversation
4. Go to **Ask NEO** and ask:  
   *“What did I promise Ravi?”*  
   or *“What did we decide about Playwright?”*

---

## 6. What is intentionally incomplete (and how to finish it)

| Missing piece              | Production path |
|----------------------------|-----------------|
| Real Speech-to-Text        | Whisper (local or API), Deepgram, AssemblyAI, or on-device Whisper.cpp |
| Speaker diarization        | pyannote / NeMo / WhisperX |
| Vector search              | Chroma / Qdrant / pgvector |
| Knowledge graph            | Neo4j or SQLite + recursive CTEs |
| Proper VAD                 | WebRTC VAD or Silero VAD on ESP32 / server |
| Encrypted storage & TLS    | mbedTLS on device + HTTPS + device certs |
| Battery / fuel gauge       | MAX17048 or BQ27441 |
| Multi-mic beamforming      | 2–4 mics + ESP-ADF or custom DSP |
| Local-first mode           | Ollama / llama.cpp on phone or mini-PC |

The architecture in the original product document is preserved; this MVP gives you a **running spine** you can extend.

---

## 7. Architecture (MVP)

```
[INMP441] --I2S--> [ESP32-S3]
                      |  VAD + circular buffer
                      |  Privacy switch
                      v
                 Wi-Fi HTTP POST (raw PCM)
                      |
                      v
              [TypeScript Backend]
                      |  store PCM + metadata
                      |  (optional) STT
                      |  stealth/ox-alpha → structured memory
                      v
                 SQLite + files
                      |
                      v
              [React Dashboard]
                 Timeline / Search / Ask NEO
```

---

## 8. Next engineering steps (priority order)

1. Wire real STT (Whisper) on the backend so uploaded PCM becomes real transcripts
2. Improve chunking & conversation boundary detection
3. Add speaker enrollment + diarization
4. Replace keyword search with embeddings (Ox Alpha or local model)
5. Add knowledge-graph edges (person ↔ project ↔ decision)
6. Move to HTTPS + device identity
7. Battery power architecture + deep-sleep state machine
8. 3D enclosure (pendant / clip) and DFM for small batch

---

**Principle:**  
*The device captures. The memory system understands. NEO reasons. The user owns the memory.*

You now have a working foundation. Flash the firmware, start the backend, open the dashboard, and begin building the rest of the vision on top of it.
