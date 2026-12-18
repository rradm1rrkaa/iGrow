"use client";
import { Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { generateProgram, type GeneratedProgram } from "@/actions/coach";
import { createProgram } from "@/actions/programs";
import { WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/dates";
import { fmt } from "@/lib/format";

export function ProgramGenerator({ enabled }: { enabled: boolean }) {
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [wishes, setWishes] = useState("");
  const [program, setProgram] = useState<GeneratedProgram | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const toggle = (d: number) => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()));
  const run = (fn: () => Promise<{ error?: string } | void>) => start(async () => {
    setError("");
    try { const r = await fn(); if (r?.error) setError(r.error); } catch { setError("Нет связи с сервером. Попробуйте ещё раз."); }
  });

  if (!enabled) return <div className="card"><b>ИИ-тренер пока не подключён.</b> Соберите программу из шаблона или с нуля.</div>;

  if (program) return (
    <div className="space-y-5">
      <section className="card">
        <h2 className="h1">{program.name}</h2>
        <p className="mt-2">{program.comment}</p>
        {program.fromHistory.length > 0 && <p className="mt-2 text-sm text-muted">Веса для {program.fromHistory.length} упр. рассчитаны по вашим последним результатам: из оценки максимума под нижнюю границу повторов с запасом.</p>}
      </section>
      {program.days.map((d) => (
        <section key={d.weekday}>
          <h3 className="h2 mb-2">{WEEKDAYS[d.weekday - 1]}{d.name !== WEEKDAYS[d.weekday - 1] && ` · ${d.name}`}</h3>
          <ul className="divide-y divide-line rounded-3xl bg-surface px-4">
            {d.items.map((i) => (
              <li key={i.exerciseId} className="flex items-baseline justify-between gap-3 py-3">
                <span className="font-semibold">{program.names[i.exerciseId]}</span>
                <span className="num flex-none text-lg">{i.sets}×{i.repsMin === i.repsMax ? i.repsMin : `${i.repsMin}–${i.repsMax}`}{i.weight ? ` · ${fmt(i.weight)} кг` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
      <div className="grid gap-2">
        <button type="button" className="btn btn-main" disabled={busy} onClick={() => run(() => createProgram(program))}>Сохранить и сделать активной</button>
        <button type="button" className="btn" disabled={busy} onClick={() => setProgram(null)}>Изменить пожелания</button>
      </div>
      <p className="text-sm text-muted">После сохранения программу можно поправить вручную: веса, подходы и упражнения.</p>
    </div>
  );

  return (
    <form className="space-y-6" onSubmit={(e) => {
      e.preventDefault();
      run(async () => { const r = await generateProgram({ weekdays: days, wishes }); if (r.program) setProgram(r.program); return r; });
    }}>
      <fieldset>
        <legend className="h2 mb-3">В какие дни тренируетесь</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS_SHORT.map((d, i) => (
            <button key={d} type="button" aria-pressed={days.includes(i + 1)} aria-label={WEEKDAYS[i]} onClick={() => toggle(i + 1)}
              className={`grid h-12 place-items-center rounded-2xl font-semibold ${days.includes(i + 1) ? "bg-accent text-on-accent" : "bg-surface text-muted"}`}>{d}</button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">От 2 до 6 дней. Выбрано: {days.length}</p>
      </fieldset>
      <div>
        <label htmlFor="wishes" className="h2 mb-3 block">Пожелания</label>
        <textarea id="wishes" className="input min-h-28" maxLength={500} value={wishes} onChange={(e) => setWishes(e.target.value)}
          placeholder="Например: больше плеч и рук, без становой, болит колено, тренируюсь до часа" />
        <p className="mt-2 text-sm text-muted">Тренер учтёт и ваш разговор с ним в чате.</p>
      </div>
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
      <button type="submit" className="btn btn-main w-full" disabled={busy || days.length < 2 || days.length > 6}>
        <Sparkles size={20} aria-hidden />{busy ? "Тренер собирает программу…" : "Собрать программу"}
      </button>
    </form>
  );
}
