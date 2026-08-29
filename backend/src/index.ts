import "dotenv/config";
import express from "express";
import cors from "cors";
import audioRouter from "./routes/audio.js";
import memoryRouter from "./routes/memory.js";
import deviceRouter from "./routes/device.js";
import "./db.js";

const app = express();
const PORT = parseInt(process.env.PORT || "3000");

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "neo-backend", model: process.env.OPENROUTER_MODEL });
});

app.use("/api/audio", audioRouter);
app.use("/api/memory", memoryRouter);
app.use("/api/device", deviceRouter);

app.listen(PORT, process.env.HOST || "0.0.0.0", () => {
  console.log(`NEO Backend listening on http://0.0.0.0:${PORT}`);
  console.log(`Model: ${process.env.OPENROUTER_MODEL || "stealth/ox-alpha"}`);
});