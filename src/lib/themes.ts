/** pair: куда ведёт кнопка «солнце/луна». */
export const THEMES = [
  { id: "white", name: "Жёлто-белая", bg: "#f5f4ee", accent: "#ffd60a", dark: false, pair: "black" },
  { id: "black", name: "Жёлто-чёрная", bg: "#0e0e0b", accent: "#ffd60a", dark: true, pair: "white" },
  { id: "lime-light", name: "Зелёная светлая", bg: "#f2f5ee", accent: "#a5e02a", dark: false, pair: "lime" },
  { id: "lime", name: "Зелёная тёмная", bg: "#15181a", accent: "#b9f23a", dark: true, pair: "lime-light" },
  { id: "violet-light", name: "Фиолетовая светлая", bg: "#f5f3fa", accent: "#6d3be0", dark: false, pair: "violet" },
  { id: "violet", name: "Фиолетовая тёмная", bg: "#120e1c", accent: "#b794ff", dark: true, pair: "violet-light" },
  { id: "night", name: "Синяя с янтарём", bg: "#0a1124", accent: "#ffb22e", dark: true, pair: "white" },
] as const;
export const getTheme = (id?: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];
