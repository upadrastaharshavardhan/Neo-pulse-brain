import { useEffect, useState } from "react";
import { getDigest, getConversations } from "../lib/api";

export default function Home() {
  const [digest, setDigest] = useState<any>(null);
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    getDigest().then(setDigest).catch(console.error);
    getConversations(8).then(setRecent).catch(console.error);
  }, []);

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Daily Memory</h1>
      <p style={{ color: "var(--muted)", marginBottom: 32 }}>
        Your private external memory — grounded in real conversations.
      </p>

      {digest && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 16,
            marginBottom: 40,
          }}
        >
          {[
            ["Conversations", digest.conversations],
            ["Topics", digest.topics?.length || 0],
            ["People", digest.people?.length || 0],
            ["Tasks", digest.tasks],
            ["Commitments", digest.commitments],
          ].map(([label, val]) => (
            <div
              key={label as string}
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                padding: 20,
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 700 }}>{val}</div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>{label}</div>
            </div>
          ))}
        </div>
      )}

      <h2 style={{ fontSize: 18, marginBottom: 16 }}>Recent</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {recent.map((c) => (
          <div
            key={c.id}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: 16,
            }}
          >
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
              {new Date(c.started_at).toLocaleString()} · {c.device_id}
            </div>
            <div style={{ fontWeight: 500 }}>{c.summary}</div>
            {c.topics?.length > 0 && (
              <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                {c.topics.map((t: string) => (
                  <span
                    key={t}
                    style={{
                      fontSize: 11,
                      background: "#1e293b",
                      padding: "2px 8px",
                      borderRadius: 99,
                      color: "var(--muted)",
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {recent.length === 0 && (
          <p style={{ color: "var(--muted)" }}>
            No memories yet. Flash the ESP32 firmware or inject a transcript.
          </p>
        )}
      </div>
    </div>
  );
}