import { Router } from "express";
import { db } from "../db.js";
import { answerFromMemory, processConversation } from "../services/openrouter.js";
import { v4 as uuid } from "uuid";

const router = Router();

// List recent conversations
router.get("/conversations", (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const rows = db
    .prepare(
      `SELECT id, device_id, started_at, ended_at, duration_ms, language, summary, topics, tasks, commitments, people, created_at
       FROM conversations ORDER BY started_at DESC LIMIT ?`
    )
    .all(limit);
  res.json(rows.map((r: any) => ({
    ...r,
    topics: JSON.parse(r.topics || "[]"),
    tasks: JSON.parse(r.tasks || "[]"),
    commitments: JSON.parse(r.commitments || "[]"),
    people: JSON.parse(r.people || "[]"),
  })));
});

// Get single conversation
router.get("/conversations/:id", (req, res) => {
  const row = db.prepare(`SELECT * FROM conversations WHERE id = ?`).get(req.params.id) as any;
  if (!row) return res.status(404).json({ error: "not found" });
  res.json({
    ...row,
    topics: JSON.parse(row.topics || "[]"),
    tasks: JSON.parse(row.tasks || "[]"),
    commitments: JSON.parse(row.commitments || "[]"),
    people: JSON.parse(row.people || "[]"),
  });
});

// Manual transcript injection (useful before real STT is wired)
router.post("/conversations/manual", async (req, res) => {
  try {
    const { transcript, deviceId = "manual", startedAt = Date.now() } = req.body;
    if (!transcript) return res.status(400).json({ error: "transcript required" });

    const structured = await processConversation(transcript, {
      deviceId,
      startedAt,
    });

    const id = uuid();
    db.prepare(
      `INSERT INTO conversations
       (id, device_id, started_at, ended_at, duration_ms, language, transcript, summary, topics, tasks, commitments, people)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      deviceId,
      startedAt,
      Date.now(),
      0,
      structured.language || "en",
      transcript,
      structured.summary,
      JSON.stringify(structured.topics || []),
      JSON.stringify(structured.tasks || []),
      JSON.stringify(structured.commitments || []),
      JSON.stringify(structured.people || [])
    );

    res.json({ id, ...structured });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Search (simple keyword + later vector)
router.get("/search", (req, res) => {
  const q = (req.query.q as string || "").toLowerCase();
  if (!q) return res.json([]);
  const rows = db
    .prepare(
      `SELECT id, started_at, summary, transcript, topics, people
       FROM conversations
       WHERE lower(summary) LIKE ? OR lower(transcript) LIKE ? OR lower(topics) LIKE ?
       ORDER BY started_at DESC LIMIT 30`
    )
    .all(`%${q}%`, `%${q}%`, `%${q}%`);
  res.json(rows);
});

// NEO Chat — answer grounded in memory
router.post("/ask", async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: "question required" });

    // Naive retrieval — production uses hybrid vector + keyword + graph
    const keywords = question.toLowerCase().split(/\s+/).filter((w: string) => w.length > 3);
    let memories: any[] = [];
    if (keywords.length) {
      const like = keywords.map(() => `lower(summary) LIKE ? OR lower(transcript) LIKE ?`).join(" OR ");
      const params = keywords.flatMap((k: string) => [`%${k}%`, `%${k}%`]);
      memories = db
        .prepare(
          `SELECT id, summary, transcript, started_at FROM conversations
           WHERE ${like} ORDER BY started_at DESC LIMIT 8`
        )
        .all(...params);
    }
    if (memories.length === 0) {
      memories = db
        .prepare(`SELECT id, summary, transcript, started_at FROM conversations ORDER BY started_at DESC LIMIT 5`)
        .all();
    }

    const answer = await answerFromMemory(question, memories);
    res.json({ answer, sources: memories.map((m) => m.id) });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Daily digest
router.get("/digest/today", (req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const rows = db
    .prepare(`SELECT * FROM conversations WHERE started_at >= ? ORDER BY started_at`)
    .all(start.getTime()) as any[];

  const topics = new Set<string>();
  const people = new Set<string>();
  let taskCount = 0;
  let commitmentCount = 0;

  rows.forEach((r) => {
    JSON.parse(r.topics || "[]").forEach((t: string) => topics.add(t));
    JSON.parse(r.people || "[]").forEach((p: string) => people.add(p));
    taskCount += JSON.parse(r.tasks || "[]").length;
    commitmentCount += JSON.parse(r.commitments || "[]").length;
  });

  res.json({
    date: start.toISOString().slice(0, 10),
    conversations: rows.length,
    topics: [...topics],
    people: [...people],
    tasks: taskCount,
    commitments: commitmentCount,
    items: rows.map((r) => ({
      id: r.id,
      summary: r.summary,
      started_at: r.started_at,
    })),
  });
});

export default router;