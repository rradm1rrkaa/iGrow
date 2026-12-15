// История из задания. Заливается seed-скриптом только в аккаунт DEMO_EMAIL.
// Запись: "упражнение | вес×повторы,повторы; вес×повторы | RIR/RIR". «–» вместо веса: вес не записан или не нужен.
export const DEMO_WORKOUTS: { date: string; name: string; deload?: boolean; items: string[] }[] = [
  { date: "2026-11-23", name: "Грудь и руки", items: ["bench-press|60×8,8,8|4/4/2–3", "incline-db-press|22.5×10,10|2–3/2", "pec-deck|45×12,12|2–3/2", "supination-curl|15×10,9|2/1", "preacher-curl|45×12,12|2/1", "triceps-pushdown|60×13,12|2/1", "skullcrusher|32.5×12,12|2–3/2", "wrist-curl|17.5×20,20|3+/3+", "reverse-cable-curl|45×12,12|2/1", "dead-hang|–×52,44"] },
  { date: "2026-11-26", name: "Бицепс и грудь", items: ["supination-curl|15×10,10,10|1/1–2/0", "hammer-curl|15×10,10|2/1", "preacher-curl|45×12,12|2/0", "db-bench-press|22.5×11,10,10|2/2/3", "low-crossover|20×11,12|2/2", "pec-deck|45×14,14|3/2", "lateral-raise|–×18,19|4+/3–4", "wrist-curl|17.5×20,22|4/2–3", "reverse-cable-curl|45×15,14|2/0", "dead-hang|–×52,34"] },
  { date: "2026-11-30", name: "Грудь и руки", items: ["bench-press|65×8,8,8|3/2/2–3", "incline-db-press|22.5×12|1–2", "pec-deck|50×11,11|1–2", "supination-curl|15×10,12|1,5–2/1", "preacher-curl|45×12,12|2/2", "skullcrusher|32.5×12,12|3/3", "triceps-pushdown|60×13,11|0–1/1", "reverse-cable-curl|45×15,15|2/1", "wrist-curl|20×20|2", "dead-hang|–×49,55"] },
  { date: "2026-12-03", name: "Бицепс и грудь", items: ["supination-curl|15×12,12,11", "preacher-curl|50×11;60×8", "hammer-curl|15×12,14", "incline-db-press|22.5×12;25×12,12", "pec-deck|50×12,11", "low-crossover|20×12,12", "lateral-raise|12.5×15,15,15", "wrist-curl|20×20,17", "wrist-extension|9×20", "dead-hang|–×53,46"] },
  { date: "2026-12-04", name: "Трицепс и плечи", items: ["triceps-pushdown|60×12,11,11", "skullcrusher|32.5×12;35×11", "overhead-extension|30×12;40×8", "lateral-raise|12.5×15,15,15", "cable-lateral-raise|10×15,15"] },
  { date: "2026-12-07", name: "Грудь и руки", items: ["bench-press|70×6,6,6|2/2/2", "incline-db-press|25×12,12", "pec-deck|50×12;60×9", "preacher-curl|50×12,11", "supination-curl|15×10,10", "triceps-pushdown|60×12,12", "skullcrusher|35×12,12", "wrist-curl|20×20,17", "reverse-cable-curl|50×12,12", "dead-hang|–×54,43"] },
  { date: "2026-12-08", name: "Спина и ноги", items: ["lat-pulldown|50×12,12,11", "seated-row|50×12,12,12", "t-bar-row|45×12,11", "hack-squat|150×12,12", "leg-extension|70×15,15", "leg-curl|45×13,13", "cable-crunch|65×12,11", "hanging-knee-raise|–×15,15"] },
  { date: "2026-12-10", name: "Бицепс и грудь", items: ["supination-curl|15×12,12,11", "preacher-curl|50×12;55×10", "hammer-curl|15×12,12", "incline-db-press|25×12,11,12", "pec-deck|50×12,12", "lateral-raise|12.5×18,17,18", "wrist-curl|20×20,20", "wrist-extension|8×20", "dead-hang|–×53,45"] },
  { date: "2026-12-11", name: "Трицепс и плечи", items: ["triceps-pushdown|65×12,12", "skullcrusher|35×12,12", "overhead-extension|35×9,10", "smith-press|55×10,12", "cable-lateral-raise|12.5×15,15", "lateral-raise|12.5×18,15,17"] },
  { date: "2026-12-14", name: "Грудь и руки", deload: true, items: ["bench-press|55×8,8|5+/5+", "incline-db-press|22.5×12,12|3–4/3", "pec-deck|45×15,15|3–4/3", "supination-curl|12.5×12,12|4/4", "preacher-curl|45×12,12|4/3", "triceps-pushdown|50×12,12|5/4", "skullcrusher|32.5×12,12|3/3", "wrist-curl|15×20,20|7+", "reverse-cable-curl|40×15,15|6+", "dead-hang|–×65,40"] },
];
// Рабочие веса программы вне разгрузки
export const DEMO_WEIGHTS: Record<string, number> = {
  "bench-press": 70, "incline-db-press": 25, "pec-deck": 50, "preacher-curl": 50, "supination-curl": 15, "triceps-pushdown": 65,
  skullcrusher: 35, "wrist-curl": 20, "reverse-cable-curl": 50, "lat-pulldown": 50, "seated-row": 50, "t-bar-row": 45, "hack-squat": 150,
  "leg-extension": 70, "leg-curl": 45, "cable-crunch": 65, "hammer-curl": 15, "low-crossover": 20, "lateral-raise": 12.5, "wrist-extension": 8,
  "overhead-extension": 35, "smith-press": 55, "cable-lateral-raise": 12.5,
};
export const DEMO_DELOAD_FROM = "2026-12-14";

export function parseDemoItem(item: string) {
  const [exerciseId, work, rirs] = item.split("|");
  const rir = rirs?.split("/") ?? [];
  const sets = work.split(";").flatMap((part) => {
    const [w, reps] = part.trim().split("×");
    return reps.split(",").map((r) => ({ weight: w === "–" ? null : Number(w), reps: Number(r) }));
  });
  return { exerciseId, sets: sets.map((s, i) => ({ ...s, rir: rir[i] ?? null })) };
}
