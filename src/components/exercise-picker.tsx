"use client";
import type { ExerciseLite } from "@/lib/exercises";
import { ExerciseBrowser } from "./exercise-browser";
import { Sheet } from "./sheet";

/** Выбор упражнения: окно всегда одной высоты, листается только список. */
export function ExercisePicker({ title, items, onPick, onClose, initialMuscle }: {
  title: string; items: ExerciseLite[]; onPick: (e: ExerciseLite) => void; onClose: () => void; initialMuscle?: string;
}) {
  return <Sheet title={title} onClose={onClose} tall><ExerciseBrowser items={items} onPick={onPick} initialMuscle={initialMuscle} /></Sheet>;
}
