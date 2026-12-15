export const THEMES = [
  { id: "black", name: "Жёлто-чёрная", bg: "#0e0e0b", accent: "#ffd60a" },
  { id: "white", name: "Жёлто-белая", bg: "#f5f4ee", accent: "#ffd60a" },
  { id: "lime", name: "Графит и лайм", bg: "#15181a", accent: "#b9f23a" },
  { id: "night", name: "Ночной синий и янтарь", bg: "#0a1124", accent: "#ffb22e" },
] as const;
export const getTheme = (id?: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];
