"use client";
import { SendHorizontal, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { askCoach, clearCoach } from "@/actions/coach";
import { ActionButton } from "./action-button";

type Msg = { id: string; role: "user" | "assistant"; content: string };
const QUICK = [
  "Я первую неделю в зале. Нужны ли мне протеин, креатин, гейнер или предтрен?",
  "Хочу поменять программу под себя",
  "Почему мой вес в жиме стоит на месте?",
  "Сколько белка мне нужно в день?",
];

export function CoachChat({ initial, enabled, left }: { initial: Msg[]; enabled: boolean; left: number }) {
  const [msgs, setMsgs] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [rest, setRest] = useState(left);
  const [busy, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs.length, busy]);

  function send(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setError("");
    setMsgs((m) => [...m, { id: `u${Date.now()}`, role: "user", content: question }]);
    setText("");
    start(async () => {
      try {
        const r = await askCoach(question);
        if (r.error) { setError(r.error); setMsgs((m) => m.slice(0, -1)); setText(question); return; }
        setMsgs((m) => [...m, { id: `a${Date.now()}`, role: "assistant", content: r.reply! }]);
        setRest((n) => n - 1);
      } catch {
        setError("Нет связи с сервером. Попробуйте ещё раз.");
        setMsgs((m) => m.slice(0, -1));
        setText(question);
      }
    });
  }

  if (!enabled) return (
    <div className="card">
      <p><b>ИИ-тренер пока не подключён.</b> Владельцу сайта нужно добавить ключ Groq в настройки сервера.</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <Link href="/program/ai" className="btn btn-main w-full"><Sparkles size={20} aria-hidden />Собрать программу с ИИ</Link>
      {msgs.length === 0 && (
        <section>
          <p className="mb-3 text-muted">Спросите о тренировках, питании, добавках или восстановлении. Например:</p>
          <ul className="space-y-2">
            {QUICK.map((q) => <li key={q}><button type="button" className="w-full rounded-2xl bg-surface p-4 text-left font-semibold" onClick={() => send(q)}>{q}</button></li>)}
          </ul>
        </section>
      )}
      <ol className="space-y-3" aria-live="polite">
        {msgs.map((m) => (
          <li key={m.id} className={`appear max-w-[88%] whitespace-pre-line rounded-3xl px-4 py-3 ${m.role === "user" ? "ml-auto bg-accent text-on-accent" : "bg-surface"}`}>
            <span className="sr-only">{m.role === "user" ? "Вы: " : "Тренер: "}</span>{m.content}
          </li>
        ))}
        {busy && <li className="w-fit rounded-3xl bg-surface px-4 py-3 text-muted" role="status">Тренер думает…</li>}
      </ol>
      <div ref={end} />
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
      <form className="sticky bottom-[calc(5.5rem+var(--sab))] flex gap-2 rounded-3xl bg-bg py-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <label className="sr-only" htmlFor="coach-q">Вопрос тренеру</label>
        <textarea id="coach-q" className="input min-h-[3.25rem] flex-1 resize-none !py-3" rows={1} maxLength={500} placeholder="Ваш вопрос"
          value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }} />
        <button type="submit" className="btn btn-main !px-4" disabled={busy || !text.trim()} aria-label="Отправить"><SendHorizontal size={22} aria-hidden /></button>
      </form>
      <div className="flex items-center justify-between gap-3 text-sm text-muted">
        <span>Осталось вопросов на сегодня: {Math.max(0, rest)}</span>
        {msgs.length > 0 && (
          <ActionButton className="btn btn-sm !bg-transparent text-muted" action={async () => { await clearCoach(); setMsgs([]); }}
            confirm={{ title: "Очистить переписку?", text: "Все сообщения с тренером удалятся. Это нельзя отменить.", yes: "Очистить" }}>
            <Trash2 size={18} aria-hidden />Очистить
          </ActionButton>
        )}
      </div>
    </div>
  );
}
