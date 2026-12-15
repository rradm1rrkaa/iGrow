import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { WorkoutForm } from "@/components/workout-form";
import { listExercises } from "@/lib/exercises";
import { getPlanContext } from "@/lib/programs";
import { getLastTimes } from "@/lib/workouts";

export const metadata: Metadata = { title: "Внести тренировку" };

export default async function Page() {
  const { profile, program } = await getPlanContext();
  const [exercises, last] = await Promise.all([listExercises(), getLastTimes(profile.userId)]);
  return (
    <>
      <BackLink href="/history">История</BackLink>
      <h1 className="h1 mb-5">Внести тренировку</h1>
      <WorkoutForm today={profile.today} exercises={exercises} days={program?.days.filter((d) => d.items.length)} last={last} />
    </>
  );
}
