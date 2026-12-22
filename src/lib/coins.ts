import "server-only";
import { and, count, countDistinct, eq, gte, inArray, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { bodyWeights, coachMessages, coinEvents, foodLogs, sets, workouts } from "@/db/schema";
import { mondayOf } from "./dates";
import type { Profile } from "./session";
import { isHoliday } from "./themes";

export type Quest = { key: string; group: "day" | "week" | "goal"; name: string; amount: number; have: number; need: number; done: boolean; claimed: boolean };

export const getBalance = cache(async (userId: string) => {
  const [r] = await db.select({ n: sql<number>`coalesce(sum(${coinEvents.amount}), 0)::int` }).from(coinEvents).where(eq(coinEvents.userId, userId));
  return r.n;
});
export const getOwned = async (userId: string) =>
  (await db.select({ key: coinEvents.key }).from(coinEvents).where(and(eq(coinEvents.userId, userId), sql`${coinEvents.key} like 'buy:%'`))).map((r) => r.key.slice(4));

/** Готовность заданий считается по дневнику на сервере: клиент присылает только ключ награды. */
export async function getQuests(p: Profile): Promise<Quest[]> {
  const day = p.today, monday = mondayOf(day);
  const [done, food, weighed, asked] = await Promise.all([
    // Полноценной считаем тренировку от пяти подходов
    db.select({ date: workouts.date }).from(workouts).innerJoin(sets, eq(sets.workoutId, workouts.id))
      .where(eq(workouts.userId, p.userId)).groupBy(workouts.id).having(gte(count(sets.id), 5)),
    db.select({ n: countDistinct(foodLogs.meal) }).from(foodLogs).where(and(eq(foodLogs.userId, p.userId), eq(foodLogs.date, day))),
    db.select({ n: count() }).from(bodyWeights).where(and(eq(bodyWeights.userId, p.userId), eq(bodyWeights.date, day))),
    db.select({ n: count() }).from(coachMessages).where(and(eq(coachMessages.userId, p.userId), eq(coachMessages.role, "user"),
      sql`(${coachMessages.createdAt} at time zone ${p.timezone})::date = ${day}::date`)),
  ]);
  const days = new Set(done.map((w) => w.date));
  const week = [...days].filter((d) => d >= monday && d <= day).length;
  const list: Omit<Quest, "done" | "claimed">[] = [
    { key: `workout:${day}`, group: "day", name: "Провести тренировку, от 5 подходов", amount: 50, have: days.has(day) ? 1 : 0, need: 1 },
    { key: `food:${day}`, group: "day", name: "Записать три приёма пищи", amount: 15, have: food[0].n, need: 3 },
    { key: `weight:${day}`, group: "day", name: "Взвеситься", amount: 10, have: weighed[0].n, need: 1 },
    { key: `coach:${day}`, group: "day", name: "Спросить ИИ-тренера", amount: 5, have: asked[0].n, need: 1 },
    ...(isHoliday() ? [{ key: `gift:${day}`, group: "day" as const, name: "Подарок под ёлкой", amount: 25, have: 1, need: 1 }] : []),
    { key: `week:${monday}`, group: "week", name: "Три тренировки за неделю", amount: 100, have: week, need: 3 },
    ...([[1, 50], [10, 200], [25, 400], [50, 800], [100, 1500]] as const).map(([need, amount]) =>
      ({ key: `total:${need}`, group: "goal" as const, name: need === 1 ? "Первая тренировка" : `Тренировок в дневнике: ${need}`, amount, have: days.size, need })),
  ];
  const got = new Set((await db.select({ key: coinEvents.key }).from(coinEvents)
    .where(and(eq(coinEvents.userId, p.userId), inArray(coinEvents.key, list.map((q) => q.key))))).map((r) => r.key));
  return list.map((q) => ({ ...q, have: Math.min(q.have, q.need), done: q.have >= q.need || got.has(q.key), claimed: got.has(q.key) }));
}
