import { Router } from "express";
import { db } from "../db.js";

const router = Router();

router.post("/register", (req, res) => {
  const { deviceId, fw } = req.body;
  if (!deviceId) return res.status(400).json({ error: "deviceId required" });
  db.prepare(
    `INSERT INTO devices (id, fw, last_seen) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET fw = excluded.fw, last_seen = excluded.last_seen`
  ).run(deviceId, fw || "unknown", Date.now());
  res.json({ ok: true });
});

router.get("/list", (_req, res) => {
  const rows = db.prepare(`SELECT * FROM devices ORDER BY last_seen DESC`).all();
  res.json(rows);
});

router.get("/status/:id", (req, res) => {
  const row = db.prepare(`SELECT * FROM devices WHERE id = ?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: "not found" });
  res.json(row);
});

export default router;