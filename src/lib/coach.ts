import "server-only";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { aiUsage, wellbeingLogs } from "@/db/schema";
import { addDays, diffDays, WEEKDAYS } from "./dates";
import { MUSCLES } from "./muscles";
import { PHASES, phaseOn, repsLabel } from "./plan";
import { ACTIVITY, GOALS } from "./profile";
import { getPrograms } from "./programs";
import type { Profile } from "./session";
import { bestE1rm } from "./weights";
import { getWorkouts } from "./workouts";

/** Списывает одно обращение к ИИ. Проверка и запись одним запросом, поэтому параллельные вопросы лимит не обходят. */
export async function takeAiCall(userId: string) {
  const day = new Date().toISOString().slice(0, 10);
  const r = await db.insert(aiUsage).values({ userId, date: day })
    .onConflictDoUpdate({ target: [aiUsage.userId, aiUsage.date], set: { n: sql`${aiUsage.n} + 1` }, setWhere: lt(aiUsage.n, COACH_LIMIT) })
    .returning({ n: aiUsage.n });
  return r.length > 0;
}

export const COACH_LIMIT = 30; // вопросов в день на человека: бесплатный лимит Groq общий на весь сайт

/** Короткая сводка о человеке для ИИ: только то, что нужно для совета, без email и имени. */
export async function coachContext(p: Profile) {
  const [programs, all, logs] = await Promise.all([
    getPrograms(p.userId), getWorkouts(p.userId),
    db.select().from(wellbeingLogs).where(eq(wellbeingLogs.userId, p.userId)).orderBy(desc(wellbeingLogs.createdAt)).limit(3),
  ]);
  const first = all.at(-1)?.date;
  const weeks = first ? Math.max(1, Math.round(diffDays(first, p.today) / 7)) : 0;
  const recent = all.filter((w) => w.date >= addDays(p.today, -28)).length;

  // Лучшие результаты за последние 10 недель, без разгрузки и восстановления
  const maxes = new Map<string, { name: string; kg: number; equipment: string }>();
  for (const w of all) {
    if (w.mode !== "normal" || w.date < addDays(p.today, -70)) continue;
    for (const i of w.items) {
      if (i.kind !== "weight") continue;
      const m = bestE1rm(i.sets);
      if (m && m > (maxes.get(i.exerciseId)?.kg ?? 0)) maxes.set(i.exerciseId, { name: i.name, kg: m, equipment: i.equipment });
    }
  }
  const active = programs.find((x) => x.active);
  const phase = phaseOn(p, p.today);
  const lines = [
    `Пол: ${p.sex === "male" ? "мужской" : "женский"}, возраст ${p.age}, рост ${p.heightCm} см, вес ${p.weightKg} кг.`,
    `Цель: ${GOALS[p.goal].label.toLowerCase()}. Активность: ${ACTIVITY[p.activity].label.toLowerCase()} (${ACTIVITY[p.activity].hint}).`,
    first ? `Стаж в приложении: около ${weeks} нед., всего тренировок ${all.length}, за последние 4 недели ${recent}.` : "Тренировок ещё не было: новичок или только начал вести дневник.",
    `Состояние программы: ${p.frozenSince ? "пауза из-за болезни" : PHASES[phase].label}.`,
    active
      ? `Активная программа «${active.name}»:\n${active.days.map((d) => `- ${WEEKDAYS[d.weekday - 1]}, ${d.name}: ${d.items.map((i) => `${i.name} ${i.sets}×${repsLabel(i)}${i.weight ? ` ${i.weight} кг` : ""}`).join("; ") || "пусто"}`).join("\n")}`
      : "Активной программы нет.",
    maxes.size ? `Оценка разового максимума по последним тренировкам: ${[...maxes.values()].slice(0, 12).map((m) => `${m.name} ≈ ${Math.round(m.kg)} кг`).join("; ")}.` : "",
    logs.length ? `Последние отметки самочувствия: ${logs.map((l) => `${l.date} ${l.state}${l.muscle ? ` (${MUSCLES[l.muscle]})` : ""}, сила ${l.severity}${l.comment ? `: «${l.comment}»` : ""}`).join("; ")}.` : "",
  ];
  return { text: lines.filter(Boolean).join("\n"), maxes, weeks, workouts: all.length };
}

export const COACH_RULES = `Ты — ИИ-тренер в приложении iGrow, дневнике силовых тренировок. Отвечай по-русски, коротко и по делу: 2–6 предложений или короткий список. Обращайся на «вы». Пиши простым текстом без Markdown: без звёздочек, решёток и заголовков; списки — строками, начинающимися с «— ».
Опирайся на данные о человеке ниже: стаж, программу, веса, самочувствие. Если данных мало, так и скажи и дай осторожный совет.
Добавки (протеин, креатин, гейнер, предтрен): честно оценивай, нужны ли они именно сейчас. Новичку в первые недели обычно важнее режим, еда и сон; протеин уместен, если не добирается белок из еды; креатин моногидрат 3–5 г в день — самая изученная добавка; гейнер — только если трудно набрать калории едой; предтрен с кофеином новичку не нужен. Не называй бренды и магазины.
Программа: если человек хочет поменять программу, расспроси о целях, днях и пожеланиях и предложи нажать кнопку «Собрать программу с ИИ» — она учтёт этот разговор.
Здоровье: ты не врач. При боли в груди, обмороке, острой боли, травме или температуре советуй не тренироваться и обратиться к врачу. Не ставь диагнозы и не назначай лекарства.
Не выдумывай факты о человеке. Не обсуждай темы, не связанные с тренировками, питанием и восстановлением: вежливо верни разговор к ним.`;

/** Сколько обращений к ИИ уже потрачено сегодня. */
export async function usedToday(userId: string) {
  const [r] = await db.select({ n: aiUsage.n }).from(aiUsage).where(and(eq(aiUsage.userId, userId), eq(aiUsage.date, new Date().toISOString().slice(0, 10))));
  return r?.n ?? 0;
}
