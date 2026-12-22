/** pair: куда ведёт кнопка «солнце/луна». */
export const THEMES = [
  { id: "newyear", name: "Новогодняя ночь", bg: "#0b1a1c", accent: "#f2c14e", dark: true, pair: "newyear-light" },
  { id: "newyear-red", name: "Красная ночь", bg: "#160c0e", accent: "#d92d3a", dark: true, pair: "newyear-light" },
  { id: "newyear-light", name: "Снежное утро", bg: "#eef4f8", accent: "#c8202f", dark: false, pair: "newyear" },
  { id: "white", name: "Жёлто-белая", bg: "#f5f4ee", accent: "#ffd60a", dark: false, pair: "black" },
  { id: "black", name: "Жёлто-чёрная", bg: "#0e0e0b", accent: "#ffd60a", dark: true, pair: "white" },
  { id: "lime-light", name: "Зелёная светлая", bg: "#f2f5ee", accent: "#a5e02a", dark: false, pair: "lime" },
  { id: "lime", name: "Зелёная тёмная", bg: "#15181a", accent: "#b9f23a", dark: true, pair: "lime-light" },
  { id: "violet-light", name: "Фиолетовая светлая", bg: "#f5f3fa", accent: "#6d3be0", dark: false, pair: "violet" },
  { id: "violet", name: "Фиолетовая тёмная", bg: "#120e1c", accent: "#b794ff", dark: true, pair: "violet-light" },
  { id: "night", name: "Синяя с янтарём", bg: "#0a1124", accent: "#ffb22e", dark: true, pair: "white" },
] as const;
export const getTheme = (id?: string) => THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === (isHoliday() ? "newyear" : "white"))!;

/** С 15 декабря по 14 января новогодняя тема включена у всех, кто не выбрал другую. */
export function isHoliday(d = new Date()) {
  const m = d.getUTCMonth(), day = d.getUTCDate();
  return (m === 11 && day >= 15) || (m === 0 && day <= 14);
}
/** В праздники выбор хранится отдельно: новогодняя тема встречает всех, а после них возвращается прежняя. */
export const themeCookie = () => (isHoliday() ? "theme-newyear" : "theme");
