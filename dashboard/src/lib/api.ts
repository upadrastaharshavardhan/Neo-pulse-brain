const BASE = import.meta.env.VITE_API_URL || "";

export async function getConversations(limit = 40) {
  const r = await fetch(`${BASE}/api/memory/conversations?limit=${limit}`);
  return r.json();
}

export async function getConversation(id: string) {
  const r = await fetch(`${BASE}/api/memory/conversations/${id}`);
  return r.json();
}

export async function search(q: string) {
  const r = await fetch(`${BASE}/api/memory/search?q=${encodeURIComponent(q)}`);
  return r.json();
}

export async function askNeo(question: string) {
  const r = await fetch(`${BASE}/api/memory/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  return r.json();
}

export async function injectTranscript(transcript: string) {
  const r = await fetch(`${BASE}/api/memory/conversations/manual`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript }),
  });
  return r.json();
}

export async function getDigest() {
  const r = await fetch(`${BASE}/api/memory/digest/today`);
  return r.json();
}

export async function getDevices() {
  const r = await fetch(`${BASE}/api/device/list`);
  return r.json();
}