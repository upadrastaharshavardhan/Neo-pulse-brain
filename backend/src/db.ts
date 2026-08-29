import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(__dirname, "../../data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "neo.db");
export const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS devices (
    id TEXT PRIMARY KEY,
    fw TEXT,
    last_seen INTEGER,
    battery INTEGER DEFAULT -1
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    device_id TEXT,
    started_at INTEGER,
    ended_at INTEGER,
    duration_ms INTEGER,
    language TEXT DEFAULT 'en',
    raw_audio_path TEXT,
    transcript TEXT,
    summary TEXT,
    topics TEXT,          -- JSON array
    tasks TEXT,           -- JSON array
    commitments TEXT,     -- JSON array
    people TEXT,          -- JSON array
    embedding TEXT,       -- JSON vector (placeholder)
    created_at INTEGER DEFAULT (strftime('%s','now') * 1000)
  );

  CREATE TABLE IF NOT EXISTS audio_chunks (
    id TEXT PRIMARY KEY,
    conversation_id TEXT,
    device_id TEXT,
    timestamp INTEGER,
    sample_rate INTEGER,
    channels INTEGER,
    bits INTEGER,
    path TEXT,
    processed INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS memory_events (
    id TEXT PRIMARY KEY,
    conversation_id TEXT,
    type TEXT,            -- decision | task | commitment | person | topic
    content TEXT,
    metadata TEXT,        -- JSON
    timestamp INTEGER
  );

  CREATE INDEX IF NOT EXISTS idx_conv_started ON conversations(started_at);
  CREATE INDEX IF NOT EXISTS idx_chunks_device ON audio_chunks(device_id);
`);

console.log("SQLite ready:", dbPath);