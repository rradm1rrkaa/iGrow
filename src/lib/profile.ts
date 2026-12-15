export const ACTIVITY = {
  low: { label: "Низкая", hint: "сидячая работа, мало движения", k: 1.2 },
  light: { label: "Лёгкая", hint: "1–3 тренировки в неделю", k: 1.375 },
  medium: { label: "Средняя", hint: "3–5 тренировок в неделю", k: 1.55 },
  high: { label: "Высокая", hint: "6–7 тренировок в неделю", k: 1.725 },
  extreme: { label: "Очень высокая", hint: "физический труд и тренировки", k: 1.9 },
} as const;
export const GOALS = {
  gain: { label: "Набор", k: 1.1, protein: 1.8 },
  keep: { label: "Поддержание", k: 1, protein: 1.6 },
  cut: { label: "Сушка", k: 0.83, protein: 2 },
} as const;
export type Activity = keyof typeof ACTIVITY;
export type Goal = keyof typeof GOALS;
