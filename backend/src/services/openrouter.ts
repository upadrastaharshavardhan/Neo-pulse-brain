const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = process.env.OPENROUTER_MODEL || "stealth/ox-alpha";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function callOxAlpha(
  messages: ChatMessage[],
  opts: { temperature?: number; max_tokens?: number } = {}
): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }

  const body = {
    model: MODEL,
    messages,
    temperature: opts.temperature ?? 0.3,
    max_tokens: opts.max_tokens ?? 4096,
  };

  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://neo-memory.local",
      "X-Title": "NEO Personal Memory OS",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenRouter ${res.status}: ${text}`);
  }

  const data = (await res.json()) as any;
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from model");
  return content as string;
}

/** Turn a raw (or placeholder) transcript into structured memory */
export async function processConversation(
  transcript: string,
  meta: { deviceId: string; startedAt: number }
) {
  const system = `You are NEO, a private personal memory OS.
Extract structured knowledge from the conversation transcript.
Return ONLY valid JSON with this exact shape:
{
  "summary": "2-4 sentence summary",
  "topics": ["topic1", "topic2"],
  "people": ["name1"],
  "decisions": ["decision text"],
  "tasks": [{"text": "...", "owner": "user|other", "deadline": "ISO or null", "confidence": 0.0-1.0}],
  "commitments": [{"text": "...", "who": "...", "deadline": "...", "confidence": 0.0-1.0}],
  "important_statements": ["..."],
  "language": "en|hi|te|ta|..."
}
Never invent facts that are not in the transcript. If uncertain, lower confidence.`;

  const user = `Device: ${meta.deviceId}
Timestamp: ${new Date(meta.startedAt).toISOString()}

TRANSCRIPT:
${transcript}`;

  const raw = await callOxAlpha([
    { role: "system", content: system },
    { role: "user", content: user },
  ]);

  // Extract JSON even if model wraps it in markdown
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Model did not return JSON");
  return JSON.parse(match[0]);
}

/** Answer a user question grounded in memories */
export async function answerFromMemory(
  question: string,
  memories: { id: string; summary: string; transcript: string; started_at: number }[]
) {
  const context = memories
    .map(
      (m, i) =>
        `[Memory ${i + 1} | id=${m.id} | ${new Date(m.started_at).toISOString()}]\nSummary: ${m.summary}\nExcerpt: ${m.transcript.slice(0, 800)}`
    )
    .join("\n\n---\n\n");

  const system = `You are NEO — the user's private external memory.
Answer ONLY from the provided memories.
Rules:
- Cite memory IDs when you use them.
- Distinguish FACT (directly supported) vs INFERENCE vs UNKNOWN.
- Never hallucinate personal events.
- Be concise and helpful.`;

  const user = `USER QUESTION: ${question}

AVAILABLE MEMORIES:
${context || "(no relevant memories found)"}`;

  return callOxAlpha([
    { role: "system", content: system },
    { role: "user", content: user },
  ]);
}