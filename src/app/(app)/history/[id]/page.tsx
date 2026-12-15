import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BackLink } from "@/components/back-link";
import { WorkoutForm } from "@/components/workout-form";
import { listExercises } from "@/lib/exercises";
import { requireProfile } from "@/lib/session";
import { getWorkouts } from "@/lib/workouts";

export const metadata: Metadata = { title: "Тренировка" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const { id } = await params;
  const [workout] = z.uuid().safeParse(id).success ? await getWorkouts(profile.userId, id) : [];
  if (!workout) notFound();
  return (
    <>
      <BackLink href="/history">История</BackLink>
      <h1 className="h1 mb-5">Изменить тренировку</h1>
      <WorkoutForm today={profile.today} exercises={await listExercises()} initial={workout} />
    </>
  );
}
