// [упражнение, подходы, повторы от, повторы до, целевой RIR, отдых в секундах]
export type TemplateRow = [id: string, sets: number, repsMin: number, repsMax: number, rir?: string, rest?: number];
export type Template = { id: string; name: string; about: string; days: { weekday: number; name: string; items: TemplateRow[] }[] };

export const TEMPLATES: Template[] = [
  { id: "ppl", name: "Тяни-толкай-ноги", about: "Каждая группа раз в неделю, без лишнего объёма", days: [
    { weekday: 1, name: "Толкай", items: [["bench-press", 3, 6, 8, "2", 180], ["incline-db-press", 3, 8, 12], ["lateral-raise", 3, 12, 15, "1–2", 90], ["triceps-pushdown", 3, 10, 12, "1–2", 90], ["overhead-extension", 2, 10, 12, "1–2", 90]] },
    { weekday: 3, name: "Тяни", items: [["lat-pulldown", 3, 8, 12], ["seated-row", 3, 10, 12], ["reverse-pec-deck", 3, 12, 15, "1–2", 90], ["barbell-curl", 3, 8, 12, "2", 90], ["hammer-curl", 2, 10, 12, "1–2", 90]] },
    { weekday: 5, name: "Ноги", items: [["squat", 3, 6, 8, "2", 180], ["romanian-deadlift", 3, 8, 10, "2", 150], ["leg-extension", 2, 12, 15, "1–2", 90], ["leg-curl", 2, 12, 15, "1–2", 90], ["standing-calf-raise", 3, 12, 15, "1–2", 60], ["cable-crunch", 3, 12, 15, "2", 60]] },
  ] },
  { id: "upper-lower", name: "Верх-низ", about: "Каждая группа дважды в неделю", days: [
    { weekday: 1, name: "Верх 1", items: [["bench-press", 3, 6, 8, "2", 180], ["seated-row", 3, 8, 12], ["db-shoulder-press", 2, 8, 12], ["lat-pulldown", 2, 10, 12], ["triceps-pushdown", 2, 10, 12, "1–2", 90], ["preacher-curl", 2, 10, 12, "1–2", 90]] },
    { weekday: 2, name: "Низ 1", items: [["squat", 3, 6, 8, "2", 180], ["leg-curl", 3, 10, 12, "2", 90], ["leg-extension", 2, 12, 15, "1–2", 90], ["standing-calf-raise", 3, 12, 15, "1–2", 60], ["hanging-knee-raise", 3, 10, 15, "2", 60]] },
    { weekday: 4, name: "Верх 2", items: [["incline-db-press", 3, 8, 12], ["pull-ups", 3, 6, 10, "2", 150], ["lateral-raise", 3, 12, 15, "1–2", 90], ["t-bar-row", 2, 10, 12], ["skullcrusher", 2, 10, 12, "1–2", 90], ["hammer-curl", 2, 10, 12, "1–2", 90]] },
    { weekday: 5, name: "Низ 2", items: [["romanian-deadlift", 3, 8, 10, "2", 180], ["leg-press", 3, 10, 12, "2", 150], ["db-lunges", 2, 10, 12], ["standing-calf-raise", 3, 12, 15, "1–2", 60], ["cable-crunch", 3, 12, 15, "2", 60]] },
  ] },
  { id: "bro", name: "Бро-сплит", about: "Одна крупная группа за тренировку, пять дней", days: [
    { weekday: 1, name: "Грудь", items: [["bench-press", 3, 6, 10, "2", 180], ["incline-db-press", 3, 8, 12], ["pec-deck", 3, 12, 15, "1–2", 90], ["low-crossover", 2, 12, 15, "1–2", 90]] },
    { weekday: 2, name: "Спина", items: [["pull-ups", 3, 6, 10, "2", 150], ["barbell-row", 3, 8, 10, "2", 150], ["lat-pulldown", 3, 10, 12], ["hyperextension", 2, 12, 15, "2", 90]] },
    { weekday: 3, name: "Плечи", items: [["db-shoulder-press", 3, 8, 12], ["lateral-raise", 4, 12, 15, "1–2", 90], ["reverse-pec-deck", 3, 12, 15, "1–2", 90], ["face-pull", 2, 12, 15, "1–2", 90]] },
    { weekday: 4, name: "Ноги", items: [["squat", 3, 6, 10, "2", 180], ["leg-press", 3, 10, 12, "2", 150], ["leg-curl", 3, 10, 12, "1–2", 90], ["standing-calf-raise", 4, 12, 15, "1–2", 60]] },
    { weekday: 5, name: "Руки", items: [["barbell-curl", 3, 8, 12, "2", 90], ["close-grip-bench", 3, 8, 10], ["hammer-curl", 3, 10, 12, "1–2", 90], ["triceps-pushdown", 3, 10, 12, "1–2", 90], ["wrist-curl", 2, 15, 20, "2", 60]] },
  ] },
  { id: "fullbody", name: "Фулбоди", about: "Всё тело три раза в неделю, хорошо для старта", days: [
    { weekday: 1, name: "Всё тело А", items: [["squat", 3, 6, 8, "2–3", 180], ["bench-press", 3, 6, 8, "2–3", 180], ["seated-row", 3, 8, 12], ["lateral-raise", 2, 12, 15, "2", 90], ["plank", 2, 30, 60, "2", 60]] },
    { weekday: 3, name: "Всё тело Б", items: [["romanian-deadlift", 3, 8, 10, "2–3", 180], ["db-shoulder-press", 3, 8, 12], ["lat-pulldown", 3, 8, 12], ["hammer-curl", 2, 10, 12, "2", 90], ["cable-crunch", 2, 12, 15, "2", 60]] },
    { weekday: 5, name: "Всё тело В", items: [["leg-press", 3, 10, 12, "2", 150], ["incline-db-press", 3, 8, 12], ["t-bar-row", 3, 8, 12], ["triceps-pushdown", 2, 10, 12, "2", 90], ["standing-calf-raise", 2, 12, 15, "2", 60]] },
  ] },
  { id: "my-split", name: "Мой сплит", about: "Грудь с руками, спина с ногами, руки с грудью, трицепс с плечами", days: [
    { weekday: 1, name: "Грудь и руки", items: [["bench-press", 3, 8, 8, "2", 180], ["incline-db-press", 2, 12, 12], ["pec-deck", 2, 12, 12, "2", 90], ["preacher-curl", 2, 10, 12, "2", 90], ["supination-curl", 2, 10, 12, "2", 90], ["triceps-pushdown", 2, 12, 12, "2", 90], ["skullcrusher", 2, 12, 12, "2", 90], ["wrist-curl", 2, 20, 20, "2", 60], ["reverse-cable-curl", 2, 15, 15, "2", 60], ["dead-hang", 2, 45, 60, "0", 90]] },
    { weekday: 2, name: "Спина и ноги", items: [["lat-pulldown", 3, 12, 12], ["seated-row", 3, 12, 12], ["t-bar-row", 2, 12, 12], ["hack-squat", 2, 12, 12, "2", 150], ["leg-extension", 2, 15, 15, "2", 90], ["leg-curl", 2, 12, 12, "2", 90], ["reverse-pec-deck", 2, 20, 20, "2", 60], ["cable-crunch", 2, 12, 12, "2", 60], ["hanging-knee-raise", 2, 15, 15, "2", 60]] },
    { weekday: 4, name: "Бицепс и грудь", items: [["supination-curl", 3, 12, 12, "2", 90], ["preacher-curl", 2, 10, 12, "2", 90], ["hammer-curl", 2, 12, 12, "2", 90], ["incline-db-press", 3, 12, 12], ["pec-deck", 2, 12, 12, "2", 90], ["low-crossover", 2, 12, 12, "2", 90], ["lateral-raise", 3, 15, 15, "2", 60], ["wrist-curl", 2, 20, 20, "2", 60], ["wrist-extension", 1, 20, 20, "2", 60], ["dead-hang", 2, 45, 60, "0", 90]] },
    { weekday: 5, name: "Трицепс и плечи", items: [["triceps-pushdown", 2, 12, 12, "2", 90], ["skullcrusher", 2, 12, 12, "2", 90], ["overhead-extension", 2, 10, 12, "2", 90], ["smith-press", 2, 10, 12], ["lateral-raise", 3, 15, 15, "2", 60], ["cable-lateral-raise", 2, 15, 15, "2", 60]] },
  ] },
];
