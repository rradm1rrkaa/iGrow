import { ACTIVITY, GOALS, type Activity, type Goal } from "./profile";

type Body = { sex: "male" | "female"; age: number; heightCm: number; weightKg: number; activity: Activity; goal: Goal };
export type Macros = { kcal: number; protein: number; fat: number; carbs: number };

/** Норма по формуле Миффлина — Сан Жеора. Ниже основного обмена не опускаем. */
export function dailyNorm(b: Body): Macros & { bmr: number } {
  const bmr = 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age + (b.sex === "male" ? 5 : -161);
  const kcal = Math.round(Math.max(bmr, bmr * ACTIVITY[b.activity].k * GOALS[b.goal].k) / 10) * 10;
  const protein = Math.round(b.weightKg * GOALS[b.goal].protein);
  const fat = Math.round(b.weightKg * 0.9);
  return { bmr: Math.round(bmr), kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)) };
}
export const sumMacros = (rows: Macros[]): Macros => rows.reduce((a, r) => ({ kcal: a.kcal + r.kcal, protein: a.protein + r.protein, fat: a.fat + r.fat, carbs: a.carbs + r.carbs }), { kcal: 0, protein: 0, fat: 0, carbs: 0 });
export const bmiOf = (b: { heightCm: number; weightKg: number }) => b.weightKg / (b.heightCm / 100) ** 2;
export const MEALS = { breakfast: "Завтрак", lunch: "Обед", dinner: "Ужин", snack: "Перекус" } as const;
export type Meal = keyof typeof MEALS;
