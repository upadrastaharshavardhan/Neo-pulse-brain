import { useEffect, useState } from "react";
import { getConversations, getConversation } from "../lib/api";

export default function Timeline() {
  const [items, setItems] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => {
    getConversations(60).then(setItems);
  }, []);

  async function open(id: string) {
    const full = await getConversation(id);
    setSelected(full);
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, marginBottom: 20 }}>Memory Timeline</h1>
        <div style={{ position: "relative", paddingLeft: 24 }}>
          <div
            style={{
              position: "absolute",
              left: 7,
              top: 0,
              bottom: 0,
              width: 2,
              background: "var(--border)",
            }}
          />
          {items.map((c) => (
            <div
              key={c.id}
              onClick={() => open(c.id)}
              style={{
                marginBottom: 20,
                cursor: "pointer",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: -20,
                  top: 6,
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  background: selected?.id === c.id ? "var(--accent)" : "var(--border)",
                  border: "2px solid var(--bg)",
                }}
              />
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                {new Date(c.started_at).toLocaleString()}
              </div>
              <div style={{ fontWeight: 500, marginTop: 2 }}>{c.summary?.slice(0, 120)}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        {selected ? (
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 16,
              padding: 24,
              position: "sticky",
              top: 24,
            }}
          >
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
              {new Date(selected.started_at).toLocaleString()} · {selected.device_id}
            </div>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>{selected.summary}</h2>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                fontSize: 13,
                color: "var(--muted)",
                background: "#0d1117",
                padding: 12,
                borderRadius: 8,
                maxHeight: 300,
                overflow: "auto",
              }}
            >
              {selected.transcript}
            </pre>
            {selected.tasks?.length > 0 && (
              <>
                <h3 style={{ marginTop: 16, fontSize: 14 }}>Tasks</h3>
                <ul style={{ marginLeft: 18, fontSize: 13 }}>
                  {selected.tasks.map((t: any, i: number) => (
                    <li key={i}>{typeof t === "string" ? t : t.text}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : (
          <p style={{ color: "var(--muted)" }}>Select a memory</p>
        )}
      </div>
    </div>
  );
}