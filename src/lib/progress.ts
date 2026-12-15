// Расчёт прогресса по упражнению. Чистые функции без БД.
import { fmt } from "./format";

export type SetData = { weight: number | null; reps: number; rir: string | null };
export type Session = { workoutId: string; date: string; mode: "normal" | "deload" | "rehab"; sets: SetData[] };
export type Change = { kind: "up" | "down" | "same" | "reps" | "easy" | "first"; text: string };
export type Point = Session & { value: number; change: Change };

export const setLabel = (s: { weight: number | null; reps: number }, kind: string) =>
  kind === "time" ? `${s.reps} с` : s.weight ? `${fmt(s.weight, 2)}×${s.reps}` : String(s.reps);

const topWeight = (s: Session) => Math.max(0, ...s.sets.map((x) => x.weight ?? 0));
/** Что рисуем: рабочий вес, а без веса лучший подход (повторы или секунды). */
export const valueOf = (s: Session, kind: string) => (kind === "weight" ? topWeight(s) : Math.max(...s.sets.map((x) => x.reps)));

function compare(now: Session, prev: Session, kind: string): Change {
  const a = valueOf(prev, kind), b = valueOf(now, kind);
  if (!a || !b) return { kind: "same", text: "вес не записан" };
  const pct = ((b - a) / a) * 100;
  if (b > a) return { kind: "up", text: `▲ +${fmt(pct)}%` };
  if (b < a) return { kind: "down", text: `▼ −${fmt(Math.abs(pct))}%` };
  if (kind === "weight") {
    // Тот же вес: сравниваем повторы на нём в одинаковом числе подходов
    const at = (s: Session) => s.sets.filter((x) => x.weight === b).map((x) => x.reps);
    const x = at(prev), y = at(now), n = Math.min(x.length, y.length);
    const sum = (r: number[]) => r.slice(0, n).reduce((q, w) => q + w, 0);
    if (sum(y) > sum(x) || (sum(y) === sum(x) && y.length > x.length)) return { kind: "reps", text: "▲ повторы" };
  }
  return { kind: "same", text: "=" };
}

/** sessions идут от старых к новым. Облегчённые тренировки серые и не служат базой для сравнения. */
export function withChanges(sessions: Session[], kind: string): Point[] {
  let base: Session | null = null;
  return sessions.map((s) => {
    let change: Change;
    if (s.mode !== "normal") change = { kind: "easy", text: s.mode === "deload" ? "разгрузка" : "восстановление" };
    else {
      change = base ? compare(s, base, kind) : { kind: "first", text: "первая запись" };
      if (kind !== "weight" || topWeight(s) > 0) base = s;
    }
    return { ...s, value: valueOf(s, kind), change };
  });
}

export function bestOf(sessions: Session[], kind: string) {
  let best: { date: string; set: SetData } | null = null;
  for (const s of sessions) for (const x of s.sets) {
    const b = best?.set;
    if (!b || (kind === "weight" ? (x.weight ?? 0) > (b.weight ?? 0) || ((x.weight ?? 0) === (b.weight ?? 0) && x.reps > b.reps) : x.reps > b.reps)) best = { date: s.date, set: x };
  }
  return best;
}
export const unitOf = (kind: string) => (kind === "weight" ? "кг" : kind === "time" ? "с" : "повт.");
