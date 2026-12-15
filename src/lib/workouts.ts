import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { exercises, sets, workouts, type WorkoutNote } from "@/db/schema";

export type LastTime = { date: string; mode: string; note?: string; sets: { weight: number | null; reps: number; rir: string | null }[] };

/** Последняя обычная тренировка каждого упражнения. Разгрузка берётся, только если обычных ещё не было. */
export async function getLastTimes(userId: string): Promise<Record<string, LastTime>> {
  const latest = await db.selectDistinctOn([sets.exerciseId], { exerciseId: sets.exerciseId, workoutId: workouts.id, date: workouts.date, mode: workouts.mode, notes: workouts.notes })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).where(eq(workouts.userId, userId))
    .orderBy(sets.exerciseId, sql`(${workouts.mode} = 'normal') desc`, desc(workouts.date), desc(workouts.createdAt));
  if (!latest.length) return {};
  const rows = await db.select().from(sets).where(inArray(sets.workoutId, [...new Set(latest.map((l) => l.workoutId))])).orderBy(asc(sets.position), asc(sets.setNo));
  return Object.fromEntries(latest.map((l) => [l.exerciseId, {
    date: l.date, mode: l.mode, note: l.notes.find((n) => n.exerciseId === l.exerciseId)?.text,
    sets: rows.filter((r) => r.workoutId === l.workoutId && r.exerciseId === l.exerciseId).map((r) => ({ weight: r.weight, reps: r.reps, rir: r.rir })),
  }]));
}

/** Гантели записаны весом одной, поэтому в тоннаж идут дважды. */
export const volumeOf = (s: { weight: number | null; reps: number }, e: { kind: string; equipment: string }) =>
  e.kind === "time" || s.weight === null ? 0 : s.weight * s.reps * (e.equipment === "Гантели" ? 2 : 1);

export async function getWorkouts(userId: string, only?: string) {
  const rows = await db.select({ w: workouts, s: sets, e: { name: exercises.name, kind: exercises.kind, equipment: exercises.equipment } })
    .from(workouts).innerJoin(sets, eq(sets.workoutId, workouts.id)).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(and(eq(workouts.userId, userId), only ? eq(workouts.id, only) : undefined))
    .orderBy(desc(workouts.date), desc(workouts.createdAt), asc(sets.position), asc(sets.setNo));
  const map = new Map<string, {
    id: string; name: string; date: string; durationSec: number | null; mode: "normal" | "deload" | "rehab"; volume: number; setCount: number; notes: WorkoutNote[];
    items: { exerciseId: string; name: string; kind: string; equipment: string; sets: { weight: number | null; reps: number; rir: string | null }[] }[];
  }>();
  for (const { w, s, e } of rows) {
    let x = map.get(w.id);
    if (!x) map.set(w.id, (x = { id: w.id, name: w.name, date: w.date, durationSec: w.durationSec, mode: w.mode, volume: 0, setCount: 0, notes: w.notes, items: [] }));
    let item = x.items.find((i) => i.exerciseId === s.exerciseId);
    if (!item) x.items.push((item = { exerciseId: s.exerciseId, ...e, sets: [] }));
    item.sets.push({ weight: s.weight, reps: s.reps, rir: s.rir });
    x.volume += volumeOf(s, e);
    x.setCount++;
  }
  return [...map.values()];
}
export type WorkoutFull = Awaited<ReturnType<typeof getWorkouts>>[number];
