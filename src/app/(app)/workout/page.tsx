import type { Metadata } from "next";
import { ActiveWorkout } from "@/components/active-workout";
import { listExercises } from "@/lib/exercises";
import { phaseOn, planFor, scaleItem, type DayPlan } from "@/lib/plan";
import { getPlanContext } from "@/lib/programs";
import { getLastTimes } from "@/lib/workouts";

export const metadata: Metadata = { title: "Тренировка" };

export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { profile, program, logs } = await getPlanContext();
  const wanted = Number((await searchParams).day);
  const days = program?.days ?? [];
  const chosen = days.find((d) => d.weekday === wanted);
  const today = planFor(days, profile, logs, profile.today);
  const phase = phaseOn(profile, profile.today);
  // Другой день программы можно начать вручную, но замороженную программу нельзя
  const plan: DayPlan = chosen && today.kind !== "frozen"
    ? { date: profile.today, kind: chosen.items.length ? "workout" : "rest", name: chosen.name, phase, notes: [], items: chosen.items.map((i) => scaleItem(i, phase)) }
    : today;
  const [exercises, last] = await Promise.all([listExercises(), getLastTimes(profile.userId)]);
  return <ActiveWorkout userId={profile.userId} plan={plan} exercises={exercises} last={last} />;
}
