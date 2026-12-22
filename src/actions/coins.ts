"use server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { SHOP } from "@/data/shop";
import { db } from "@/db";
import { coinEvents, profiles } from "@/db/schema";
import { getQuests } from "@/lib/coins";
import { requireProfile } from "@/lib/session";

type Result = { error?: string };

export async function claimQuest(key: string): Promise<Result> {
  const p = await requireProfile();
  const q = (await getQuests(p)).find((x) => x.key === key);
  if (!q?.done) return { error: "Задание ещё не выполнено" };
  await db.insert(coinEvents).values({ userId: p.userId, key: q.key, amount: q.amount }).onConflictDoNothing();
  revalidatePath("/", "layout");
  return {};
}

export async function buyItem(id: string): Promise<Result> {
  const p = await requireProfile();
  const item = SHOP.find((i) => i.id === id);
  if (!item) return { error: "Такого товара нет" };
  // Блокировка на человека: одновременные покупки идут по очереди и не уводят баланс в минус
  const [, bought] = await db.batch([
    db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${p.userId}, 0))`),
    db.execute(sql`insert into coin_events (user_id, key, amount)
      select ${p.userId}::uuid, ${`buy:${item.id}`}, ${-item.price}::int
      where (select coalesce(sum(amount), 0) from coin_events where user_id = ${p.userId}::uuid) >= ${item.price}::int
      on conflict (user_id, key) do nothing returning id`),
  ]);
  if (!bought.rows.length) return { error: "Не хватает гирек или вещь уже ваша" };
  return equipItem(id, true);
}

export async function equipItem(id: string, on: boolean): Promise<Result> {
  const p = await requireProfile();
  const item = SHOP.find((i) => i.id === id);
  if (!item) return { error: "Такого товара нет" };
  const [own] = await db.select({ id: coinEvents.id }).from(coinEvents).where(and(eq(coinEvents.userId, p.userId), eq(coinEvents.key, `buy:${item.id}`)));
  if (!own) return { error: "Сначала купите эту вещь" };
  const equipped = { ...p.equipped, [item.slot]: on === true ? item.id : undefined };
  await db.update(profiles).set({ equipped }).where(eq(profiles.userId, p.userId));
  revalidatePath("/", "layout");
  return {};
}
