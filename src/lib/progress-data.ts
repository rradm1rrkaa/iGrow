import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bodyWeights } from "@/db/schema";
import { addDays } from "./dates";
import { withChanges, type Point, type Session } from "./progress";
import { getWorkouts } from "./workouts";

export type ExerciseProgress = { latest: boolean; id: string; name: string; kind: string; points: Point[] };

export async function getProgress(userId: string): Promise<ExerciseProgress[]> {
  const all = (await getWorkouts(userId)).reverse();
  const map = new Map<string, { id: string; name: string; kind: string; sessions: Session[] }>();
  for (const w of all) for (const i of w.items) {
    if (!map.has(i.exerciseId)) map.set(i.exerciseId, { id: i.exerciseId, name: i.name, kind: i.kind, sessions: [] });
    map.get(i.exerciseId)!.sessions.push({ workoutId: w.id, date: w.date, mode: w.mode, sets: i.sets });
  }
  // Первым открываем главное упражнение последней тренировки: там видно свежий результат
  const last = all.at(-1)?.items.find((i) => i.kind === "weight")?.exerciseId;
  return [...map.values()].map(({ sessions, ...e }) => ({ ...e, latest: e.id === last, points: withChanges(sessions, e.kind) }))
    .sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name, "ru"));
}

export const getBodyWeights = (userId: string) => db.select().from(bodyWeights).where(eq(bodyWeights.userId, userId)).orderBy(asc(bodyWeights.date));

export const PERIODS = [["month", "Месяц", 30], ["quarter", "3 месяца", 91], ["all", "Всё время", 0]] as const;
export function since(period: string | undefined, today: string) {
  const p = PERIODS.find(([id]) => id === period);
  return p && p[2] ? addDays(today, -p[2]) : "";
}
