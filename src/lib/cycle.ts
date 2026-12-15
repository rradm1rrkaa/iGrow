// Прогресс плана: цикл из четырёх недель, последняя заканчивается разгрузкой, если она назначена.
import { addDays, diffDays, mondayOf } from "./dates";
import type { ProgramDay } from "./plan";

export const CYCLE_WEEKS = 4;
type Logged = { name: string; date: string };
export type DayStatus = "done" | "missed" | "ahead";
export type Cycle = { start: string; week: number; weeks: number; percent: number; left: number; logged: number; status: Record<number, DayStatus>; fill: number[] };

export function cycleOf(days: ProgramDay[], workouts: Logged[], deloadFrom: string | null, today: string): Cycle | null {
  const plan = days.filter((d) => d.items.length);
  if (!plan.length) return null;
  const monday = mondayOf(today);
  const first = mondayOf(workouts.reduce((a, w) => (w.date < a ? w.date : a), today));
  let start = first, weeks = CYCLE_WEEKS;
  const deload = deloadFrom && mondayOf(deloadFrom);
  if (deload && deload <= monday && monday < addDays(deload, 7)) {
    const usual = addDays(deload, -7 * (CYCLE_WEEKS - 1));
    start = first > usual ? first : usual;
    weeks = diffDays(start, deload) / 7 + 1;
  } else {
    // После разгрузки начинается новый цикл
    const from = deload && deload < monday ? addDays(deload, 7) : first;
    start = addDays(from, Math.floor(diffDays(from, monday) / (7 * CYCLE_WEEKS)) * 7 * CYCLE_WEEKS);
  }
  const week = diffDays(start, monday) / 7 + 1;

  // Тренировку узнаём по названию дня, иначе по дню недели: её могли сделать не в свой день
  const status: Record<number, DayStatus> = {};
  const free = workouts.filter((w) => w.date >= monday && w.date <= today);
  const take = (hit: (w: Logged, d: ProgramDay) => boolean) => plan.forEach((d) => {
    if (status[d.weekday]) return;
    const n = free.findIndex((w) => hit(w, d));
    if (n >= 0) { free.splice(n, 1); status[d.weekday] = "done"; }
  });
  take((w, d) => w.name === d.name);
  take((w, d) => w.date === addDays(monday, d.weekday - 1));
  // У новичка ещё нет записей: дни до старта не считаем пропущенными
  for (const d of plan) status[d.weekday] ??= workouts.length && addDays(monday, d.weekday - 1) < today ? "missed" : "ahead";

  const left = plan.filter((d) => status[d.weekday] === "ahead").length;
  const now = (plan.length - left) / plan.length;
  return {
    start, week, weeks, left, status, percent: Math.round(((week - 1 + now) / weeks) * 100),
    logged: workouts.filter((w) => w.date >= start && w.date <= today).length,
    fill: Array.from({ length: weeks }, (_, i) => (i + 1 < week ? 1 : i + 1 === week ? now : 0)),
  };
}
