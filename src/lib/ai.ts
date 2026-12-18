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
  for (const model of MODELS) {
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
    if (res.status === 429) continue; // лимит этой модели, пробуем запасную
    if (!res.ok) {
      console.error("Groq", res.status, (await res.text()).slice(0, 300));
      return { ok: false, error: "ИИ-тренер сейчас недоступен. Попробуйте позже." };
    }
    const text: string | undefined = (await res.json()).choices?.[0]?.message?.content;
    if (!text?.trim()) return { ok: false, error: "ИИ-тренер вернул пустой ответ. Попробуйте ещё раз." };
    return { ok: true, data: text.trim() };
  }
  return { ok: false, error: BUSY };
}

export const aiText = (messages: AiMessage[]) => call(messages);

export async function aiJson<T>(messages: AiMessage[], name: string, schema: object): Promise<AiResult<T>> {
  const r = await call(messages, { name, schema });
  if (!r.ok) return r;
  try {
    return { ok: true, data: JSON.parse(r.data) as T };
  } catch {
    return { ok: false, error: "ИИ-тренер ответил в неверном формате. Попробуйте ещё раз." };
  }
}
