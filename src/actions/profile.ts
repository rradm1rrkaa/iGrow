"use server";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { bodyWeights, profiles } from "@/db/schema";
import { isDate, todayIn } from "@/lib/dates";
import { parseNum } from "@/lib/format";
import { isUuid } from "@/lib/guard";
import { ACTIVITY, GOALS, type Activity, type Goal } from "@/lib/profile";
import { requireProfile, requireUser } from "@/lib/session";
import { themeCookie, THEMES } from "@/lib/themes";

export type ProfileState = { error?: string; ok?: string; values?: Record<string, string> };

export async function saveProfile(_: ProfileState, form: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const values = Object.fromEntries([...form].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
  const fail = (error: string) => ({ error, values });

  const name = (values.name ?? "").trim();
  const age = parseNum(values.age), height = parseNum(values.height), weight = parseNum(values.weight);
  if (!name || name.length > 40) return fail("Укажите имя, до 40 символов");
  if (values.sex !== "male" && values.sex !== "female") return fail("Выберите пол");
  if (age === null || !Number.isInteger(age) || age < 12 || age > 100) return fail("Возраст: целое число от 12 до 100");
  if (height === null || height < 120 || height > 230) return fail("Рост: от 120 до 230 см");
  if (weight === null || weight < 30 || weight > 300) return fail("Вес: от 30 до 300 кг");
  if (!Object.hasOwn(ACTIVITY, values.activity)) return fail("Выберите уровень активности");
  if (!Object.hasOwn(GOALS, values.goal)) return fail("Выберите цель");

  let timezone = values.timezone || "Asia/Almaty";
  try { todayIn(timezone); } catch { timezone = "Asia/Almaty"; }

  const data = {
    name, sex: values.sex as "male" | "female", age, heightCm: height, weightKg: weight,
    activity: values.activity as Activity, goal: values.goal as Goal, timezone,
  };
  const [before] = await db.select({ w: profiles.weightKg }).from(profiles).where(eq(profiles.userId, user.id));
  await db.insert(profiles).values({ userId: user.id, ...data }).onConflictDoUpdate({ target: profiles.userId, set: data });
  if (before?.w !== weight) {
    await db.insert(bodyWeights).values({ userId: user.id, date: todayIn(timezone), kg: weight })
      .onConflictDoUpdate({ target: [bodyWeights.userId, bodyWeights.date], set: { kg: weight } });
  }
  revalidatePath("/", "layout");
  if (!before) redirect("/program");
  return { ok: "Сохранено" };
}

export async function setTheme(id: string) {
  if (!THEMES.some((t) => t.id === id)) return;
  (await cookies()).set(themeCookie(), id, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" });
}

export async function setSnow(on: boolean) {
  (await cookies()).set("snow", on ? "on" : "off", { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" });
}

export async function saveBodyWeight(date: string, kgRaw: string): Promise<{ error?: string }> {
  const profile = await requireProfile();
  const kg = parseNum(kgRaw);
  if (kg === null || kg < 30 || kg > 300) return { error: "Вес: от 30 до 300 кг" };
  if (!isDate(date) || date > profile.today) return { error: "Дата не может быть в будущем" };
  await db.insert(bodyWeights).values({ userId: profile.userId, date, kg })
    .onConflictDoUpdate({ target: [bodyWeights.userId, bodyWeights.date], set: { kg } });
  await syncWeight(profile.userId);
  return {};
}

export async function deleteBodyWeight(id: string) {
  const { id: userId } = await requireUser();
  if (!isUuid(id)) return;
  await db.delete(bodyWeights).where(and(eq(bodyWeights.id, id), eq(bodyWeights.userId, userId)));
  await syncWeight(userId);
}

/** Вес в профиле = последняя запись по дате: от него считаются калории и ИМТ. */
async function syncWeight(userId: string) {
  const [last] = await db.select().from(bodyWeights).where(eq(bodyWeights.userId, userId)).orderBy(desc(bodyWeights.date)).limit(1);
  if (last) await db.update(profiles).set({ weightKg: last.kg }).where(eq(profiles.userId, userId));
  revalidatePath("/", "layout");
}
