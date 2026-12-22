"use server";
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { exercises, profiles, programDays, programExercises, programs, sets, workouts } from "@/db/schema";
import { isDate } from "@/lib/dates";
import { isFull } from "@/lib/guard";
import { LIMITS } from "@/lib/limits";
import { requireProfile, requireUser } from "@/lib/session";
import { getWorkouts } from "@/lib/workouts";

const Input = z.object({
  id: z.uuid(), name: z.string().trim().min(1, "Назовите тренировку").max(LIMITS.name, `Название: до ${LIMITS.name} символов`),
  date: z.string().refine(isDate, "Проверьте дату"),
  durationSec: z.number().int().min(0).max(43200).nullable(),
  mode: z.enum(["normal", "deload", "rehab"]),
  light: z.boolean().optional(),
  items: z.array(z.object({
    exerciseId: z.string().max(60),
    sets: z.array(z.object({
      weight: z.number().min(0, "Вес не может быть отрицательным").max(LIMITS.weight, `Впишите допустимый вес: до ${LIMITS.weight} кг`).nullable(),
      reps: z.number().int("Повторы: целое число").min(1, "Повторы: от 1").max(LIMITS.seconds, "Слишком много повторов"),
      rir: z.string().trim().max(8, "RIR: не длиннее 8 символов").nullable(),
    })).min(1).max(30),
  })).min(1, "Запишите хотя бы один подход").max(40),
  notes: z.array(z.object({ exerciseId: z.string().max(60), text: z.string().trim().max(LIMITS.note, `Комментарий: до ${LIMITS.note} символов`) })).max(60).default([]),
});
export type WorkoutInput = z.input<typeof Input>;
export type Summary = { volume: number; setCount: number; prev: { date: string; volume: number; setCount: number } | null };

export async function saveWorkout(input: WorkoutInput): Promise<{ error?: string; summary?: Summary }> {
  const profile = await requireProfile();
  const { userId } = profile;
  const parsed = Input.safeParse(input);
  if (!parsed.success) {
    const m = parsed.error.issues[0].message;
    return { error: /[а-я]/i.test(m) ? m : "Проверьте введённые числа" };
  }
  const w = parsed.data;
  if (w.date > profile.today) return { error: "Дата не может быть в будущем" };

  const written = w.notes.filter((n) => n.text);
  const ids = [...new Set([...w.items, ...written].map((i) => i.exerciseId))];
  const known = await db.select({ id: exercises.id, name: exercises.name, kind: exercises.kind }).from(exercises).where(inArray(exercises.id, ids));
  if (known.length !== ids.length) return { error: "Одного из упражнений нет в базе" };
  const kind = new Map(known.map((k) => [k.id, k.kind]));
  if (w.items.some((i) => kind.get(i.exerciseId) !== "time" && i.sets.some((s) => s.reps > LIMITS.reps))) return { error: `Повторы: не больше ${LIMITS.reps} за подход` };

  const [existing] = await db.select({ userId: workouts.userId }).from(workouts).where(eq(workouts.id, w.id));
  if (existing && existing.userId !== userId) return { error: "Тренировка не найдена" };

  if (!existing && await isFull(workouts, userId, 10, eq(workouts.date, w.date))) return { error: "За один день можно записать до 10 тренировок" };

  const row = { name: w.name, date: w.date, durationSec: w.durationSec, mode: w.mode,
    notes: written.map((n) => ({ exerciseId: n.exerciseId, name: known.find((k) => k.id === n.exerciseId)!.name, text: n.text })) };
  await db.batch([
    db.insert(workouts).values({ id: w.id, userId, ...row }).onConflictDoUpdate({ target: workouts.id, set: row, setWhere: eq(workouts.userId, userId) }),
    db.delete(sets).where(eq(sets.workoutId, w.id)),
    db.insert(sets).values(w.items.flatMap((i, position) => i.sets.map((s, n) => ({ workoutId: w.id, exerciseId: i.exerciseId, position, setNo: n + 1, ...s, rir: s.rir || null })))),
  ]);
  if (w.light) await db.update(profiles).set({ lightNext: false }).where(eq(profiles.userId, userId));

  // Рабочий вес в активной программе растёт вслед за результатом, но сам не снижается
  if (!existing && w.mode === "normal") {
    const days = db.select({ id: programDays.id }).from(programDays).innerJoin(programs, eq(programs.id, programDays.programId))
      .where(and(eq(programs.userId, userId), eq(programs.active, true)));
    for (const i of w.items) {
      const top = Math.max(0, ...i.sets.map((s) => s.weight ?? 0));
      if (top > 0) await db.update(programExercises).set({ weight: top })
        .where(and(inArray(programExercises.dayId, days), eq(programExercises.exerciseId, i.exerciseId), or(isNull(programExercises.weight), lt(programExercises.weight, sql`${top}::real`))));
    }
  }
  revalidatePath("/", "layout");
  const all = await getWorkouts(userId);
  const me = all.find((x) => x.id === w.id)!;
  const prev = all.find((x) => x.id !== w.id && x.name === w.name && x.date <= w.date);
  return { summary: { volume: me.volume, setCount: me.setCount, prev: prev ? { date: prev.date, volume: prev.volume, setCount: prev.setCount } : null } };
}

export async function deleteWorkout(id: string) {
  const { id: userId } = await requireUser();
  if (!z.uuid().safeParse(id).success) return;
  await db.delete(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId)));
  revalidatePath("/", "layout");
}
