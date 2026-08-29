import { Router } from "express";
import { v4 as uuid } from "uuid";
import fs from "fs";
import path from "path";
import { db } from "../db.js";
import { processConversation } from "../services/openrouter.js";

const router = Router();
const dataDir = process.env.DATA_DIR || "./data";
const audioDir = path.join(dataDir, "audio");
if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });

function expressRawMiddleware(req: any, res: any, next: any) {
  if (req.headers["content-type"] === "application/octet-stream") {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      req.body = Buffer.concat(chunks);
      next();
    });
  } else {
    next();
  }
}

// ESP32 uploads raw PCM (16-bit mono)
router.post("/upload", expressRawMiddleware, async (req, res) => {
  try {
    const deviceId = (req.headers["x-device-id"] as string) || "unknown";
    const sampleRate = parseInt((req.headers["x-sample-rate"] as string) || "16000");
    const channels = parseInt((req.headers["x-channels"] as string) || "1");
    const bits = parseInt((req.headers["x-bits"] as string) || "16");
    const ts = parseInt((req.headers["x-timestamp"] as string) || String(Date.now()));

    const body = req.body as Buffer;
    if (!body || body.length < 100) {
      return res.status(400).json({ error: "empty audio" });
    }

    const chunkId = uuid();
    const filename = `${deviceId}_${chunkId}.pcm`;
    const filepath = path.join(audioDir, filename);
    fs.writeFileSync(filepath, body);

    db.prepare(
      `INSERT INTO audio_chunks (id, device_id, timestamp, sample_rate, channels, bits, path)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(chunkId, deviceId, ts, sampleRate, channels, bits, filepath);

    // For MVP we treat each substantial chunk as a mini-conversation.
    // Real system would do VAD + silence-based segmentation on the server.
    const convId = uuid();
    const durationMs = Math.round((body.length / 2 / sampleRate) * 1000);

    // Placeholder transcript — in production replace with Whisper / Deepgram / local STT
    // Here we feed a note that audio was received so the AI can still create a stub memory.
    const placeholderTranscript = `[Audio chunk received from ${deviceId}, ${durationMs}ms, ${sampleRate}Hz mono. 
Real STT not yet wired in this MVP. User can later paste transcripts or integrate Whisper.]`;

    let structured: any = {
      summary: `Audio segment captured (${Math.round(durationMs / 1000)}s). STT pending.`,
      topics: ["audio-capture"],
      people: [],
      decisions: [],
      tasks: [],
      commitments: [],
      important_statements: [],
      language: "en",
    };

    // Optionally call the model even on placeholder so the pipeline is exercised
    try {
      structured = await processConversation(placeholderTranscript, {
        deviceId,
        startedAt: Date.now() - durationMs,
      });
    } catch (e) {
      console.warn("Ox-Alpha processing failed (continuing with stub):", e);
    }

    db.prepare(
      `INSERT INTO conversations
       (id, device_id, started_at, ended_at, duration_ms, language, raw_audio_path, transcript, summary, topics, tasks, commitments, people)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      convId,
      deviceId,
      Date.now() - durationMs,
      Date.now(),
      durationMs,
      structured.language || "en",
      filepath,
      placeholderTranscript,
      structured.summary,
      JSON.stringify(structured.topics || []),
      JSON.stringify(structured.tasks || []),
      JSON.stringify(structured.commitments || []),
      JSON.stringify(structured.people || [])
    );

    db.prepare(`UPDATE audio_chunks SET conversation_id = ?, processed = 1 WHERE id = ?`).run(
      convId,
      chunkId
    );

    res.json({ ok: true, conversationId: convId, chunkId });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;