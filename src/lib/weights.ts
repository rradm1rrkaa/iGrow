// Расчёт рабочих весов по истории, как это делает тренер. Чистые функции без БД.
import { LIMITS } from "./limits";

type SetLike = { weight: number | null; reps: number; rir: string | null };

/** Оценка разового максимума по формуле Эпли с учётом запаса повторов. */
export const e1rm = (weight: number, reps: number, rir = 0) => weight * (1 + (reps + rir) / 30);

const rirOf = (r: string | null) => {
  const n = parseFloat(String(r ?? "").replace(",", "."));
  return Number.isFinite(n) ? Math.min(n, 5) : 1; // запас не записан: считаем, что был около 1 повтора
};

/** Лучший оценочный максимум по подходам. Повторы больше 15 почти не говорят о силе, их не берём. */
export function bestE1rm(sets: SetLike[]): number | null {
  let best = 0;
  for (const s of sets) if (s.weight && s.reps > 0 && s.reps <= 15) best = Math.max(best, e1rm(s.weight, s.reps, rirOf(s.rir)));
  return best || null;
}

export const roundTo = (kg: number, step: number) => Math.max(step, Math.floor(kg / step) * step);

/**
 * Рабочий вес под заданные повторы и запас: из максимума обратно по Эпли.
 * Берём нижнюю границу повторов: все подходы проходят в диапазоне, дальше двойная прогрессия.
 */
export function workingWeight(max: number, repsMin: number, rir: string, step: number) {
  const kg = max / (1 + (repsMin + rirOf(rir)) / 30);
  return Math.min(LIMITS.weight, roundTo(kg, step || 2.5));
}
