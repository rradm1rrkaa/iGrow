/** Единые пределы ввода: ими пользуются и поля, и серверные проверки. */
export const LIMITS = { weight: 300, planReps: 25, reps: 100, seconds: 600, sets: 12, rest: 600, name: 40, note: 200 } as const;

/** Оставляет в поле только число, которое помещается по длине: целая часть не длиннее, чем у max. */
export function cleanNum(v: string, max: number, decimal = false) {
  const [int, ...rest] = v.replace(/[^\d.,]/g, "").split(/[.,]/);
  const head = int.slice(0, String(max).length);
  return decimal && rest.length ? `${head || "0"},${rest.join("").slice(0, 2)}` : head;
}
export const cleanRir = (v: string) => v.replace(/[^\d+\-–.,]/g, "").slice(0, 8);
