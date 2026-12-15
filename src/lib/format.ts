/** Число по-русски: 32.5 → «32,5». */
export const fmt = (n: number, digits = 1) => n.toLocaleString("ru-RU", { maximumFractionDigits: digits });

/** Разбор ввода: запятая и точка равноправны. Пустое или не число → null. */
export function parseNum(v: unknown): number | null {
  const s = String(v ?? "").trim().replace(/\s/g, "").replace(",", ".");
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  return b === 1 ? one : b >= 2 && b <= 4 ? few : many;
}
export const count = (n: number, one: string, few: string, many: string) => `${n} ${plural(n, one, few, many)}`;

export function fmtDuration(sec: number) {
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч ${m % 60} мин`;
}
