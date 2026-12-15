import type { Metadata } from "next";
import { ExerciseBrowser } from "@/components/exercise-browser";
import { listExercises } from "@/lib/exercises";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Упражнения" };

export default async function Page() {
  await requireUser();
  return (
    <>
      <h1 className="h1 mb-4">Упражнения</h1>
      <ExerciseBrowser items={await listExercises()} />
    </>
  );
}
