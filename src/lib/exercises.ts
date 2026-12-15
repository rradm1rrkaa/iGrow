import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { exercises } from "@/db/schema";

export const listExercises = () =>
  db.select({
    id: exercises.id, name: exercises.name, muscle: exercises.muscle, primary: exercises.primary,
    equipment: exercises.equipment, kind: exercises.kind, step: exercises.step, photos: exercises.photos,
  }).from(exercises).orderBy(asc(exercises.name));
export type ExerciseLite = Awaited<ReturnType<typeof listExercises>>[number];

export async function getExercise(id: string) {
  const [e] = await db.select().from(exercises).where(eq(exercises.id, id));
  return e ?? null;
}
