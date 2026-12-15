export const MUSCLES: Record<string, string> = {
  chest: "Грудь", back: "Спина", front_delt: "Передняя дельта", side_delt: "Средняя дельта", rear_delt: "Задняя дельта",
  biceps: "Бицепс", triceps: "Трицепс", forearms: "Предплечья", legs: "Ноги", abs: "Пресс",
};
export const SHOULDERS = ["front_delt", "side_delt", "rear_delt"];
/** Крупные группы для фильтра: плечи раскрываются на три пучка. */
export const GROUPS = [
  ["chest", "Грудь"], ["back", "Спина"], ["shoulders", "Плечи"], ["biceps", "Бицепс"],
  ["triceps", "Трицепс"], ["forearms", "Предплечья"], ["legs", "Ноги"], ["abs", "Пресс"],
] as const;
export const groupOf = (muscle: string) => (SHOULDERS.includes(muscle) ? "shoulders" : muscle);
