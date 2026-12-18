import "server-only";
import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { exercises, programDays, programExercises, programs, wellbeingLogs, workouts } from "@/db/schema";
import { addDays } from "./dates";
import type { PlanItem, Program } from "./plan";
import { requireProfile } from "./session";

export const getPrograms = cache(async (userId: string): Promise<Program[]> => {
  const list = await db.select().from(programs).where(eq(programs.userId, userId)).orderBy(desc(programs.active), desc(programs.createdAt));
  if (!list.length) return [];
  const rows = await db.select({ day: programDays, item: programExercises, ex: exercises })
    .from(programDays)
    .leftJoin(programExercises, eq(programExercises.dayId, programDays.id))
    .leftJoin(exercises, eq(exercises.id, programExercises.exerciseId))
    .where(inArray(programDays.programId, list.map((p) => p.id)))
    .orderBy(asc(programDays.weekday), asc(programExercises.position));
  return list.map((p) => {
    const days = new Map<string, Program["days"][number]>();
    for (const { day, item, ex } of rows) {
      if (day.programId !== p.id) continue;
      if (!days.has(day.id)) days.set(day.id, { weekday: day.weekday, name: day.name, items: [] });
      if (item && ex) days.get(day.id)!.items.push({
        exerciseId: ex.id, name: ex.name, muscle: ex.muscle, kind: ex.kind, step: ex.step, photo: ex.photos[0] ?? null, photo2: ex.photos[1] ?? null, equipment: ex.equipment,
        sets: item.sets, repsMin: item.repsMin, repsMax: item.repsMax, weight: item.weight, rir: item.rir, restSec: item.restSec,
      } satisfies PlanItem);
    }
    return { id: p.id, name: p.name, active: p.active, days: [...days.values()] };
  });
});

export const getWorkoutDates = (userId: string) => db.select({ name: workouts.name, date: workouts.date }).from(workouts).where(eq(workouts.userId, userId));

/** Всё, что нужно для плана дня: профиль, активная программа и свежая крепатура. */
export const getPlanContext = cache(async () => {
  const profile = await requireProfile();
  const [all, logs] = await Promise.all([
    getPrograms(profile.userId),
    db.select({ date: wellbeingLogs.date, severity: wellbeingLogs.severity, muscle: wellbeingLogs.muscle }).from(wellbeingLogs)
      .where(and(eq(wellbeingLogs.userId, profile.userId), eq(wellbeingLogs.state, "soreness"), gte(wellbeingLogs.date, addDays(profile.today, -3)))),
  ]);
  return { profile, program: all.find((p) => p.active) ?? null, logs };
});
