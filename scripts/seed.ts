// npm run db:seed: заполняет базу упражнений и продуктов.
// Если задан DEMO_EMAIL, заливает демо-историю в этот (уже зарегистрированный) аккаунт. Повторный запуск безопасен.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { and, eq, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { DEMO_DELOAD_FROM, DEMO_WEIGHTS, DEMO_WORKOUTS, parseDemoItem } from "../src/data/demo";
import { EXERCISES } from "../src/data/exercises";
import { FOODS } from "../src/data/foods";
import { TEMPLATES } from "../src/data/templates";
import { authUser } from "../src/db/auth-schema";
import * as t from "../src/db/schema";

const db = drizzle(neon(process.env.DATABASE_URL!));
const uuidFrom = (s: string) => createHash("sha256").update(s).digest("hex").replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, "$1-$2-4$3-8$4-$5");

// Вся база free-exercise-db, переведённая скриптом exercises-import.mjs
const EXTRA: (typeof t.exercises.$inferInsert)[] = existsSync("src/data/exercises-extra.json")
  ? JSON.parse(readFileSync("src/data/exercises-extra.json", "utf8")) : [];

async function base() {
  const rows = [...EXERCISES.map(({ photo, ...e }) => ({
    ...e, kind: e.kind ?? "weight", step: e.step ?? 2.5,
    photos: photo ? [0, 1].map((i) => `/exercises/img/${e.id}-${i}.webp`) : [],
  })), ...EXTRA];
  for (let i = 0; i < rows.length; i += 200) await db.insert(t.exercises).values(rows.slice(i, i + 200)).onConflictDoUpdate({
    target: t.exercises.id,
    set: Object.fromEntries((["name", "muscle", "primary", "secondary", "equipment", "kind", "step", "steps", "mistakes", "photos"] as const)
      .map((k) => [k, sql.raw(`excluded."${t.exercises[k].name}"`)])),
  });
  const known = new Map((await db.select({ id: t.foods.id, name: t.foods.name }).from(t.foods).where(isNull(t.foods.userId))).map((f) => [f.name, f.id]));
  const fresh = FOODS.filter((f) => !known.has(f.name));
  if (fresh.length) await db.insert(t.foods).values(fresh);
  for (const f of FOODS) if (known.has(f.name)) await db.update(t.foods).set(f).where(eq(t.foods.id, known.get(f.name)!));
  console.log(`Упражнений: ${rows.length}, продуктов: ${FOODS.length}`);
}

async function demo(email: string) {
  const [user] = await db.select().from(authUser).where(eq(authUser.email, email.toLowerCase()));
  if (!user) return console.error(`Аккаунт ${email} не найден. Сначала зарегистрируйтесь на сайте и заполните анкету.`);
  const [profile] = await db.select().from(t.profiles).where(eq(t.profiles.userId, user.id));
  if (!profile) return console.error("Сначала заполните анкету в этом аккаунте.");

  for (const w of DEMO_WORKOUTS) {
    const id = uuidFrom(`${user.id}:${w.date}`);
    await db.batch([
      db.delete(t.workouts).where(and(eq(t.workouts.id, id), eq(t.workouts.userId, user.id))),
      db.insert(t.workouts).values({ id, userId: user.id, name: w.name, date: w.date, mode: w.deload ? "deload" : "normal" }),
      db.insert(t.sets).values(w.items.flatMap((item, position) => {
        const { exerciseId, sets } = parseDemoItem(item);
        return sets.map((s, i) => ({ workoutId: id, exerciseId, position, setNo: i + 1, ...s }));
      })),
    ]);
  }
  const tpl = TEMPLATES.find((x) => x.id === "my-split")!;
  const programId = uuidFrom(`${user.id}:program`);
  const [exists] = await db.select().from(t.programs).where(eq(t.programs.id, programId));
  if (!exists) {
    await db.update(t.programs).set({ active: false }).where(eq(t.programs.userId, user.id));
    await db.insert(t.programs).values({ id: programId, userId: user.id, name: tpl.name, active: true });
    for (const d of tpl.days) {
      const [day] = await db.insert(t.programDays).values({ programId, weekday: d.weekday, name: d.name }).returning();
      await db.insert(t.programExercises).values(d.items.map(([exerciseId, sets, repsMin, repsMax, rir = "2", restSec = 120], position) => ({
        dayId: day.id, exerciseId, position, sets, repsMin, repsMax, rir, restSec, weight: DEMO_WEIGHTS[exerciseId] ?? null,
      })));
    }
  }
  await db.update(t.profiles).set({ deloadFrom: DEMO_DELOAD_FROM }).where(eq(t.profiles.userId, user.id));
  console.log(`Демо-история залита: ${DEMO_WORKOUTS.length} тренировок`);
}

async function main() {
  await base();
  if (process.env.DEMO_EMAIL) await demo(process.env.DEMO_EMAIL);
}
main().catch((e) => { console.error(e); process.exit(1); });
