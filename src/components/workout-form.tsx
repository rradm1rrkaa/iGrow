"use client";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteWorkout, saveWorkout } from "@/actions/workouts";
import { WEEKDAYS_SHORT } from "@/lib/dates";
import type { ExerciseLite } from "@/lib/exercises";
import { parseNum } from "@/lib/format";
import { cleanNum, cleanRir, LIMITS } from "@/lib/limits";
import type { ProgramDay } from "@/lib/plan";
import type { LastTime, WorkoutFull } from "@/lib/workouts";
import { ActionButton } from "./action-button";
import { ExercisePicker } from "./exercise-picker";
import { toText } from "./stepper";

type Row = { w: string; r: string; rir: string };
type Block = { exerciseId: string; rows: Row[]; note: string };

/** Запись тренировки задним числом и правка сохранённой. */
export function WorkoutForm({ today, exercises, days = [], last = {}, initial }: {
  today: string; exercises: ExerciseLite[]; days?: ProgramDay[]; last?: Record<string, LastTime>; initial?: WorkoutFull;
}) {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const [id] = useState(() => initial?.id ?? crypto.randomUUID());
  const [name, setName] = useState(initial?.name ?? "Тренировка");
  const [date, setDate] = useState(initial?.date ?? today);
  const [minutes, setMinutes] = useState(initial?.durationSec ? String(Math.round(initial.durationSec / 60)) : "");
  const [mode, setMode] = useState<"normal" | "deload" | "rehab">(initial?.mode ?? "normal");
  const [blocks, setBlocks] = useState<Block[]>(() => initial?.items.map((i) => ({ exerciseId: i.exerciseId, rows: i.sets.map((s) => ({ w: toText(s.weight), r: toText(s.reps), rir: s.rir ?? "" })), note: initial.notes.find((n) => n.exerciseId === i.exerciseId)?.text ?? "" })) ?? []);
  // Комментарии к упражнениям, которые в тот день пропустили
  const [skipped, setSkipped] = useState(() => initial?.notes.filter((n) => !initial.items.some((i) => i.exerciseId === n.exerciseId)) ?? []);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();

  const rowsFor = (exerciseId: string, n: number, weight: number | null): Row[] => {
    const before = last[exerciseId]?.sets;
    return Array.from({ length: n }, (_, i) => { const s = before?.[i] ?? before?.at(-1); return { w: toText(s?.weight ?? weight), r: "", rir: "" }; });
  };
  const fill = (d: ProgramDay) => { setName(d.name.slice(0, LIMITS.name)); setBlocks(d.items.map((i) => ({ exerciseId: i.exerciseId, rows: rowsFor(i.exerciseId, i.sets, i.weight), note: "" }))); };
  const edit = (b: number, r: number, p: Partial<Row>) => setBlocks((all) => all.map((x, i) => (i === b ? { ...x, rows: x.rows.map((y, j) => (j === r ? { ...y, ...p } : y)) } : x)));

  const save = () => start(async () => {
    setError("");
    // Пустые строки пропускаем: их можно не заполнять
    const items = blocks.map((b) => ({ exerciseId: b.exerciseId, rows: b.rows.filter((r) => r.r.trim()) })).filter((b) => b.rows.length);
    if (!items.length) return setError("Заполните повторы хотя бы в одном подходе");
    for (const b of items) for (const r of b.rows) if (parseNum(r.r) === null || (r.w.trim() && parseNum(r.w) === null)) return setError(`Проверьте числа: ${byId.get(b.exerciseId)?.name}`);
    for (const b of items) for (const r of b.rows) {
      const ex = byId.get(b.exerciseId)!, max = ex.kind === "time" ? LIMITS.seconds : LIMITS.reps;
      if ((parseNum(r.w) ?? 0) > LIMITS.weight) return setError(`${ex.name}: впишите допустимый вес, до ${LIMITS.weight} кг`);
      if (parseNum(r.r)! < 1 || parseNum(r.r)! > max) return setError(`${ex.name}: ${ex.kind === "time" ? "секунды" : "повторы"} от 1 до ${max}`);
    }
    const min = minutes.trim() ? parseNum(minutes) : null;
    if (minutes.trim() && (min === null || min > 720)) return setError("Длительность: от 0 до 720 минут");
    try {
      const res = await saveWorkout({ id, name, date, durationSec: min === null ? null : Math.round(min * 60), mode,
        items: items.map((b) => ({ exerciseId: b.exerciseId, sets: b.rows.map((r) => ({ weight: r.w.trim() ? parseNum(r.w) : null, reps: parseNum(r.r)!, rir: r.rir.trim() || null })) })),
        notes: [...blocks.map((b) => ({ exerciseId: b.exerciseId, text: b.note })), ...skipped.map((n) => ({ exerciseId: n.exerciseId, text: n.text }))].filter((n) => n.text.trim()) });
      if (res.error) return setError(res.error);
      router.push("/history");
    } catch { setError("Нет связи с сервером. Не закрывайте страницу и попробуйте ещё раз."); }
  });
  const small = "num h-12 w-full min-w-0 rounded-xl bg-raised text-center text-2xl";

  return (
    <div className="space-y-5">
      {!initial && days.length > 0 && (
        <div>
          <span className="label">Подставить день программы</span>
          <div className="flex flex-wrap gap-2">{days.map((d) => <button key={d.weekday} type="button" className="chip" onClick={() => fill(d)}>{WEEKDAYS_SHORT[d.weekday - 1]}: {d.name}</button>)}</div>
        </div>
      )}
      <div><label className="label" htmlFor="wname">Название</label><input id="wname" className="input" value={name} maxLength={LIMITS.name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
        <div><label className="label" htmlFor="wdate">Дата</label><input id="wdate" type="date" className="input" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label className="label" htmlFor="wmin">Минут</label><input id="wmin" className="input" inputMode="numeric" placeholder="необязательно" value={minutes} onChange={(e) => setMinutes(cleanNum(e.target.value, 720))} /></div>
      </div>
      <div>
        <label className="label" htmlFor="wmode">Тип тренировки</label>
        <select id="wmode" className="input" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
          <option value="normal">Обычная</option><option value="deload">Разгрузка</option><option value="rehab">Восстановление после паузы</option>
        </select>
      </div>

      {blocks.map((b, bi) => {
        const ex = byId.get(b.exerciseId)!;
        const timed = ex.kind === "time";
        return (
          <section key={b.exerciseId} className="card !p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-bold">{ex.name}</h2>
              <button type="button" className="icon-btn" aria-label={`Убрать ${ex.name}`} onClick={() => setBlocks((x) => x.filter((_, i) => i !== bi))}><X size={20} aria-hidden /></button>
            </div>
            <div className="grid grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem] items-center gap-2 text-center text-sm text-muted">
              <span /><span>{timed ? "–" : "Вес, кг"}</span><span>{timed ? "Секунды" : "Повторы"}</span><span>RIR</span><span />
              {b.rows.map((r, ri) => (
                <div key={ri} className="contents">
                  <span className="num text-xl">{ri + 1}</span>
                  {timed ? <span /> : <input className={small} inputMode="decimal" aria-label={`${ex.name}, подход ${ri + 1}, вес`} value={r.w} onChange={(e) => edit(bi, ri, { w: cleanNum(e.target.value, LIMITS.weight, true) })} />}
                  <input className={small} inputMode="numeric" aria-label={`${ex.name}, подход ${ri + 1}, ${timed ? "секунды" : "повторы"}`} value={r.r} onChange={(e) => edit(bi, ri, { r: cleanNum(e.target.value, LIMITS.reps) })} />
                  <input className={small} maxLength={8} aria-label={`${ex.name}, подход ${ri + 1}, RIR`} value={r.rir} onChange={(e) => edit(bi, ri, { rir: cleanRir(e.target.value) })} />
                  <button type="button" className="icon-btn" aria-label={`Удалить подход ${ri + 1}: ${ex.name}`} onClick={() => setBlocks((x) => x.flatMap((y, i) => (i !== bi ? [y] : y.rows.length > 1 ? [{ ...y, rows: y.rows.filter((_, j) => j !== ri) }] : [])))}><X size={18} aria-hidden /></button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-sm mt-3 w-full" onClick={() => setBlocks((x) => x.map((y, i) => (i === bi ? { ...y, rows: [...y.rows, { ...(y.rows.at(-1) ?? { w: "" }), r: "", rir: "" }] } : y)))}>Добавить подход</button>
            <input className="input mt-2" aria-label={`${ex.name}, комментарий`} placeholder="Комментарий, если нужно" maxLength={LIMITS.note} value={b.note} onChange={(e) => setBlocks((x) => x.map((y, i) => (i === bi ? { ...y, note: e.target.value } : y)))} />
          </section>
        );
      })}
      {skipped.map((n) => (
        <section key={n.exerciseId} className="card flex items-start justify-between gap-2 !p-4">
          <div className="min-w-0"><h2 className="font-bold">{n.name}: пропущено</h2><p className="mt-1 break-words text-muted">{n.text}</p></div>
          <button type="button" className="icon-btn" aria-label={`Удалить комментарий: ${n.name}`} onClick={() => setSkipped((x) => x.filter((y) => y !== n))}><X size={20} aria-hidden /></button>
        </section>
      ))}
      <button type="button" className="btn w-full" onClick={() => setAdding(true)}><Plus size={20} aria-hidden />Добавить упражнение</button>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <button type="button" className="btn btn-main w-full !min-h-14 text-lg" disabled={busy} onClick={save}>{busy ? "Сохраняем" : "Сохранить"}</button>
      {initial && <ActionButton className="btn btn-danger w-full !bg-transparent" action={async () => { await deleteWorkout(initial.id); router.push("/history"); }}
        confirm={{ title: "Удалить тренировку?", text: "Все её подходы пропадут из истории и графиков. Вернуть их нельзя.", yes: "Удалить" }}>Удалить тренировку</ActionButton>}
      {adding && (
        <ExercisePicker title="Выберите упражнение" onClose={() => setAdding(false)}
          items={exercises.filter((e) => !blocks.some((b) => b.exerciseId === e.id))} onPick={(e) => { setBlocks((x) => [...x, { exerciseId: e.id, rows: rowsFor(e.id, 3, null), note: skipped.find((n) => n.exerciseId === e.id)?.text ?? "" }]); setSkipped((x) => x.filter((n) => n.exerciseId !== e.id)); setAdding(false); }} />
      )}
    </div>
  );
}
