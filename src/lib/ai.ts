import "server-only";

// ИИ через бесплатный тариф Groq. Ключ только в переменных окружения сервера.
const URL = "https://api.groq.com/openai/v1/chat/completions";
const MODELS = [process.env.GROQ_MODEL ?? "openai/gpt-oss-120b", "openai/gpt-oss-20b"];

export type AiMessage = { role: "system" | "user" | "assistant"; content: string };
export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };

export const aiEnabled = () => !!process.env.GROQ_API_KEY;

const BUSY = "ИИ-тренер сейчас перегружен: бесплатный лимит на сегодня закончился. Попробуйте позже.";

async function call(messages: AiMessage[], schema?: { name: string; schema: object }): Promise<AiResult<string>> {
  if (!aiEnabled()) return { ok: false, error: "ИИ-тренер пока не подключён" };
  if (schema) messages = [...messages, { role: "system", content: "Ответ — один JSON-объект строго по схеме (не массив), без текста вокруг." }];
  // Каждая модель получает две попытки: иногда она возвращает JSON не по схеме
  let fail = BUSY;
  const limited = new Set<string>();
  for (const model of MODELS.flatMap((m) => [m, m])) {
    if (limited.has(model)) continue;
    let res: Response;
    try {
      res = await fetch(URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model, messages, reasoning_effort: "low", max_completion_tokens: schema ? 6000 : 1500,
          ...(schema && { response_format: { type: "json_schema", json_schema: { ...schema, strict: true } } }),
        }),
        signal: AbortSignal.timeout(45_000),
      });
    } catch {
      return { ok: false, error: "ИИ-тренер не ответил вовремя. Попробуйте ещё раз." };
    }
    if (res.status === 429) { limited.add(model); continue; } // лимит этой модели, пробуем запасную
    if (!res.ok) {
      const body = await res.text();
      if (res.status === 400 && body.includes("json_validate_failed")) { fail = "ИИ-тренер ответил в неверном формате. Попробуйте ещё раз."; continue; }
      console.error("Groq", res.status, body.slice(0, 300));
      return { ok: false, error: "ИИ-тренер сейчас недоступен. Попробуйте позже." };
    }
    const text: string | undefined = (await res.json()).choices?.[0]?.message?.content;
    if (!text?.trim()) return { ok: false, error: "ИИ-тренер вернул пустой ответ. Попробуйте ещё раз." };
    return { ok: true, data: text.trim() };
  }
  return { ok: false, error: fail };
}

// Убирает Markdown, если модель всё же его прислала
const plain = (t: string) =>
  t.replace(/\*\*|__/g, "").replace(/^#{1,6}\s*/gm, "").replace(/^\s*[-*]\s+/gm, "— ").replace(/\n{3,}/g, "\n\n").trim();

export async function aiText(messages: AiMessage[]): Promise<AiResult<string>> {
  const r = await call(messages);
  return r.ok ? { ok: true, data: plain(r.data) } : r;
}

export async function aiJson<T>(messages: AiMessage[], name: string, schema: object): Promise<AiResult<T>> {
  const r = await call(messages, { name, schema });
  if (!r.ok) return r;
  try {
    return { ok: true, data: JSON.parse(r.data) as T };
  } catch {
    return { ok: false, error: "ИИ-тренер ответил в неверном формате. Попробуйте ещё раз." };
  }
}
