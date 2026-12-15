"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { feelBetter, reportWellbeing, type WellState } from "@/actions/wellbeing";
import { MUSCLES } from "@/lib/muscles";

const STATES: [WellState, string, string][] = [
  ["soreness", "Крепатура", "Мышцы болят после нагрузки"],
  ["hangover", "Отходняк после тренировки", "Вялость, разбитость, хочется спать"],
  ["sick", "Приболел", "Простуда или другое недомогание"],
  ["overtrained", "Перетрен", "Усталость копится, веса не идут"],
];

export function WellbeingForm({ frozen }: { frozen: boolean }) {
  const [state, setState] = useState<WellState | null>(null);
  const [severity, setSeverity] = useState(1);
  const [muscle, setMuscle] = useState("");
  const [comment, setComment] = useState("");
  const [redFlags, setRedFlags] = useState(false);
  const [error, setError] = useState("");
  const [verdict, setVerdict] = useState("");
  const [busy, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string; verdict?: string }>) => start(async () => {
    setError("");
    try { const r = await fn(); if (r.error) setError(r.error); else setVerdict(r.verdict ?? ""); } catch { setError("Нет связи с сервером. Попробуйте ещё раз."); }
  });

  if (verdict) return (
    <section role="status" className="card">
      <h2 className="h2 mb-3">Что делаем</h2>
      <p className="text-lg">{verdict}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Link href="/" className="btn btn-main">На главную</Link>
        <button type="button" className="btn" onClick={() => { setVerdict(""); setState(null); setComment(""); setRedFlags(false); }}>Изменить</button>
      </div>
    </section>
  );
  return (
    <div className="space-y-5">
      {frozen && <button type="button" className="btn btn-main !min-h-16 w-full text-xl" disabled={busy} onClick={() => run(feelBetter)}>Мне лучше</button>}
      <div className="space-y-2" role="group" aria-label="Состояние">
        {STATES.map(([id, label, about]) => (
          <button key={id} type="button" aria-pressed={state === id} onClick={() => { setState(id); setError(""); }} className={`block w-full rounded-3xl px-5 py-4 text-left ${state === id ? "bg-accent text-on-accent" : "bg-surface"}`}>
            <span className="block text-lg font-bold">{label}</span><span className={state === id ? "" : "text-muted"}>{about}</span>
          </button>
        ))}
      </div>
      {state && (
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => reportWellbeing({ state, severity, muscle, comment, redFlags })); }}>
          {state === "soreness" && (
            <div><label className="label" htmlFor="muscle">Что болит</label>
              <select id="muscle" className="input" value={muscle} onChange={(e) => setMuscle(e.target.value)}><option value="" disabled>Выберите группу мышц</option>{Object.entries(MUSCLES).map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></div>
          )}
          <div role="group" aria-label="Сила"><span className="label">Насколько сильно</span>
            <div className="flex gap-2">{["Слабо", "Средне", "Сильно"].map((l, i) => <button key={l} type="button" aria-pressed={severity === i + 1} onClick={() => setSeverity(i + 1)} className={`btn flex-1 !px-2 ${severity === i + 1 ? "btn-main" : ""}`}>{l}</button>)}</div></div>
          <div><label className="label" htmlFor="comment">Комментарий, если нужно</label><textarea id="comment" className="input min-h-24 py-3" maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} /></div>
          <label className="card flex items-start gap-4"><input type="checkbox" className="mt-0.5 size-6 flex-none accent-accent" checked={redFlags} onChange={(e) => setRedFlags(e.target.checked)} /><span>Есть температура, боль в груди, обморок или острая боль</span></label>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <button className="btn btn-main !min-h-14 w-full text-lg" disabled={busy}>{busy ? "Думаем" : "Получить совет"}</button>
        </form>
      )}
      {!state && error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
