// Даты хранятся строками «ГГГГ-ММ-ДД» в часовом поясе пользователя.
export const WEEKDAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
export const WEEKDAYS_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export const todayIn = (timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
export function addDays(d: string, n: number) {
  const x = utc(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export const diffDays = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / 864e5);
/** 1 = понедельник … 7 = воскресенье */
export const weekdayOf = (d: string) => utc(d).getUTCDay() || 7;
export const mondayOf = (d: string) => addDays(d, 1 - weekdayOf(d));
export const isDate = (d: unknown): d is string =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(utc(d).getTime()) && utc(d).toISOString().slice(0, 10) === d;
export const fmtDate = (d: string) => utc(d).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });
export const fmtShort = (d: string) => `${d.slice(8)}.${d.slice(5, 7)}`;
