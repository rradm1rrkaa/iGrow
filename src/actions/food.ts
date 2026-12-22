"use server";
import { and, eq, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { foodLogs, foods } from "@/db/schema";
import { isDate } from "@/lib/dates";
import { parseNum } from "@/lib/format";
import { isFull } from "@/lib/guard";
import { LIMITS } from "@/lib/limits";
import { MEALS, type Meal } from "@/lib/nutrition";
import { requireProfile, requireUser } from "@/lib/session";

export async function addFood(input: { date: string; meal: string; foodId: number; grams: string }): Promise<{ error?: string }> {
  const p = await requireProfile();
  const grams = parseNum(input.grams);
  if (grams === null || grams <= 0 || grams > 5000) return { error: "Вес порции: больше 0 и не больше 5000 г" };
  if (!isDate(input.date) || input.date > p.today) return { error: "Дата не может быть в будущем" };
  if (!Object.hasOwn(MEALS, input.meal) || !Number.isInteger(input.foodId)) return { error: "Выберите приём пищи и продукт" };
  const [f] = await db.select().from(foods).where(and(eq(foods.id, input.foodId), or(isNull(foods.userId), eq(foods.userId, p.userId))));
  if (!f) return { error: "Продукт не найден" };
  if (await isFull(foodLogs, p.userId, 60, eq(foodLogs.date, input.date))) return { error: "За один день можно записать до 60 продуктов" };
  const k = grams / 100;
  await db.insert(foodLogs).values({ userId: p.userId, date: input.date, meal: input.meal as Meal, foodId: f.id, name: f.name, grams, kcal: f.kcal * k, protein: f.protein * k, fat: f.fat * k, carbs: f.carbs * k });
  revalidatePath("/", "layout");
  return {};
}

export async function removeFoodLog(id: string) {
  const u = await requireUser();
  if (!z.uuid().safeParse(id).success) return;
  await db.delete(foodLogs).where(and(eq(foodLogs.id, id), eq(foodLogs.userId, u.id)));
  revalidatePath("/", "layout");
}

export async function createFood(v: { name: string; kcal: string; protein: string; fat: string; carbs: string }): Promise<{ error?: string; id?: number }> {
  const u = await requireUser();
  const name = String(v.name ?? "").trim();
  if (!name || name.length > LIMITS.name) return { error: `Название: от 1 до ${LIMITS.name} символов` };
  const [kcal, protein, fat, carbs] = [v.kcal, v.protein, v.fat, v.carbs].map(parseNum);
  if (kcal === null || protein === null || fat === null || carbs === null) return { error: "Заполните все четыре числа" };
  if (kcal > 900) return { error: "На 100 г не бывает больше 900 ккал" };
  if (protein + fat + carbs > 100.5) return { error: "Белки, жиры и углеводы вместе не могут весить больше 100 г" };
  if (await isFull(foods, u.id, 300)) return { error: "Своих продуктов может быть до 300. Удалите лишние." };
  const [f] = await db.insert(foods).values({ userId: u.id, name, category: "Мои продукты", kcal, protein, fat, carbs }).returning({ id: foods.id });
  revalidatePath("/calories");
  return { id: f.id };
}

export async function deleteFood(id: number) {
  const u = await requireUser();
  await db.delete(foods).where(and(eq(foods.id, id), eq(foods.userId, u.id)));
  revalidatePath("/calories");
}
