import { useState } from "react";
import { injectTranscript } from "../lib/api";

export default function Inject() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await injectTranscript(text);
      setResult(res);
      setText("");
    } catch (err: any) {
      setResult({ error: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Inject Memory</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        Paste a conversation transcript. NEO will extract summary, topics, tasks and commitments
        using <code>stealth/ox-alpha</code>. Useful while real STT is not yet connected.
      </p>

      <form onSubmit={submit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          placeholder={`Harsha: Let's discuss the Playwright framework for the new test suite.
Ravi: I recommend the Page Object Model. We should also add visual regression.
Harsha: OK, I'll send the API document tomorrow.`}
          style={{
            width: "100%",
            padding: 16,
            borderRadius: 12,
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--text)",
            fontFamily: "inherit",
            fontSize: 14,
            marginBottom: 12,
          }}
        />
        <button
          type="submit"
          disabled={loading || !text.trim()}
          style={{
            padding: "12px 20px",
            borderRadius: 10,
            border: "none",
            background: "var(--accent2)",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {loading ? "Processing with Ox Alpha…" : "Process & Store"}
        </button>
      </form>

      {result && (
        <pre
          style={{
            marginTop: 24,
            background: "#0d1117",
            padding: 16,
            borderRadius: 12,
            overflow: "auto",
            fontSize: 13,
          }}
        >
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}