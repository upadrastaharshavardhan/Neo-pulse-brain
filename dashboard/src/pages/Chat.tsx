import { useState } from "react";
import { askNeo } from "../lib/api";

export default function Chat() {
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    setAnswer("");
    try {
      const res = await askNeo(q);
      setAnswer(res.answer || res.error || "No answer");
      setSources(res.sources || []);
    } catch (err: any) {
      setAnswer("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Ask NEO</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        Answers are grounded in your actual memories. NEO cites sources and refuses to invent.
      </p>

      <form onSubmit={submit} style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="What did I discuss with Ravi about Playwright?"
          style={{
            flex: 1,
            padding: "12px 16px",
            borderRadius: 10,
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--text)",
            fontSize: 15,
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "12px 20px",
            borderRadius: 10,
            border: "none",
            background: "var(--accent)",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {loading ? "Thinking…" : "Ask"}
        </button>
      </form>

      {answer && (
        <div
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 20,
            whiteSpace: "pre-wrap",
            lineHeight: 1.6,
          }}
        >
          {answer}
          {sources.length > 0 && (
            <div style={{ marginTop: 16, fontSize: 12, color: "var(--muted)" }}>
              Sources: {sources.join(", ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}