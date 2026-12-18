// Правила программы: что делать в конкретный день с учётом самочувствия. Чистые функции без БД.
import { addDays, diffDays, weekdayOf } from "./dates";

export type PlanItem = {
  exerciseId: string; name: string; muscle: string; kind: "weight" | "bodyweight" | "time"; step: number; photo: string | null; photo2?: string | null; equipment: string;
  sets: number; repsMin: number; repsMax: number; weight: number | null; rir: string; restSec: number;
};
export type ProgramDay = { weekday: number; name: string; items: PlanItem[] };
export type Program = { id: string; name: string; active: boolean; days: ProgramDay[] };
export type Phase = "normal" | "deload" | "rehab1" | "rehab2" | "light";
export type BodyState = {
  frozenSince: string | null; rehabFrom: string | null; lightNext: boolean; deloadFrom: string | null; restOn: string | null;
};
export type SorenessLog = { date: string; severity: number; muscle: string | null };
export type DayPlan = {
  date: string; kind: "workout" | "rest" | "frozen"; name: string; phase: Phase; items: PlanItem[]; notes: string[];
};

export const PHASES: Record<Phase, { label: string; about: string; weight: number; sets: number; rir?: string }> = {
  normal: { label: "Обычный план", about: "", weight: 1, sets: 1 },
  deload: { label: "Разгрузка", about: "Веса около 80%, подходов меньше. Запас в 4–5 повторов.", weight: 0.8, sets: 0.6, rir: "4–5" },
  rehab1: { label: "Возвращение, неделя 1", about: "Веса 50–60% и половина подходов.", weight: 0.55, sets: 0.5, rir: "5+" },
  rehab2: { label: "Возвращение, неделя 2", about: "Веса 70–80%, подходы по плану.", weight: 0.75, sets: 1, rir: "3–4" },
  light: { label: "Облегчённая тренировка", about: "Одна лёгкая тренировка после короткой паузы, дальше обычный план.", weight: 0.75, sets: 0.6, rir: "4" },
};
/** Как тренировка помечается в статистике: облегчённые не считаются регрессом. */
export const modeOf = (p: Phase) => (p === "normal" ? "normal" : p === "deload" ? "deload" : "rehab") as "normal" | "deload" | "rehab";

export function phaseOn(s: BodyState, date: string): Phase {
  if (s.rehabFrom && date >= s.rehabFrom) {
    const d = diffDays(s.rehabFrom, date);
    if (d < 7) return "rehab1";
    if (d < 14) return "rehab2";
  }
  if (s.lightNext) return "light";
  if (s.deloadFrom && date >= s.deloadFrom && diffDays(s.deloadFrom, date) < 7) return "deload";
  return "normal";
}

export function scaleItem(i: PlanItem, phase: Phase): PlanItem {
  const p = PHASES[phase];
  if (phase === "normal") return i;
  return {
    ...i, sets: Math.max(1, Math.ceil(i.sets * p.sets)), rir: p.rir ?? i.rir,
    weight: i.weight === null ? null : Math.max(i.step, Math.round((i.weight * p.weight) / i.step) * i.step),
  };
}

/** Сильная крепатура убирает группу на день записи и следующий, а на третий день возвращает пропущенное. */
export const isPostponed = (logs: SorenessLog[], muscle: string, date: string) =>
  logs.some((l) => l.severity === 3 && l.muscle === muscle && (date === l.date || date === addDays(l.date, 1)));

export function planFor(days: ProgramDay[], s: BodyState, logs: SorenessLog[], date: string): DayPlan {
  const base = days.find((d) => d.weekday === weekdayOf(date));
  const phase = phaseOn(s, date);
  const out: DayPlan = { date, kind: "rest", name: base?.name ?? "Отдых", phase, items: [], notes: [] };
  if (s.frozenSince && date >= s.frozenSince) return { ...out, kind: "frozen", items: [] };
  if (s.restOn === date) return { ...out, name: "Отдых", notes: ["Сегодня восстановление: сон, еда, вода. Следующая тренировка остаётся по плану."] };

  let items = (base?.items ?? []).filter((i) => !isPostponed(logs, i.muscle, date));
  const removed = (base?.items ?? []).length - items.length;
  if (removed) out.notes.push("Часть упражнений перенесена из-за сильной крепатуры.");

  for (const l of logs) {
    if (l.severity === 3 && l.muscle && date === addDays(l.date, 2) && !isPostponed(logs, l.muscle, date)) {
      const missed = [l.date, addDays(l.date, 1)].flatMap((d) => days.find((x) => x.weekday === weekdayOf(d))?.items ?? []).filter((i) => i.muscle === l.muscle);
      const add = missed.filter((m, n) => missed.findIndex((x) => x.exerciseId === m.exerciseId) === n && !items.some((i) => i.exerciseId === m.exerciseId));
      if (add.length) {
        items = [...items, ...add];
        out.notes.push("Добавлены упражнения, перенесённые из-за крепатуры.");
        if (!base) out.name = "Перенесённая тренировка";
      }
    }
  }
  const sore = new Set(logs.filter((l) => l.severity < 3 && (date === l.date || date === addDays(l.date, 1))).map((l) => l.muscle));
  if (items.some((i) => sore.has(i.muscle))) out.notes.push("На группу с крепатурой на один подход меньше.");
  items = items.map((i) => scaleItem(sore.has(i.muscle) ? { ...i, sets: Math.max(1, i.sets - 1) } : i, phase));
  return { ...out, kind: items.length ? "workout" : "rest", items };
}

export function nextWorkout(days: ProgramDay[], s: BodyState, logs: SorenessLog[], after: string): DayPlan | null {
  for (let n = 1; n <= 8; n++) {
    const p = planFor(days, s, logs, addDays(after, n));
    if (p.kind === "workout") return p;
  }
  return null;
}

export const repsLabel = (i: Pick<PlanItem, "repsMin" | "repsMax" | "kind">) =>
  `${i.repsMin === i.repsMax ? i.repsMin : `${i.repsMin}–${i.repsMax}`}${i.kind === "time" ? " с" : ""}`;
