"use client";
import { useSyncExternalStore } from "react";
import type { LastTime } from "@/lib/workouts";
import type { Phase, PlanItem } from "@/lib/plan";

export type SetRow = { weight: number | null; reps: number; rir: string | null };
export type DraftItem = PlanItem & { key: string; skipped: boolean; done: SetRow[]; last: LastTime | null; note?: string };
/** endsAt: метка времени окончания. Пауза: endsAt = null, остаток в left. */
export type Timer = { total: number; endsAt: number | null; left: number };
export type Draft = { id: string; date: string; name: string; phase: Phase; startedAt: number; current: number; items: DraftItem[]; timer: Timer | null };

// Черновик живёт в localStorage под ключом пользователя: переживает перезагрузку и пропажу сети.
const cache = new Map<string, Draft | null>();
const listeners = new Set<() => void>();
const storageKey = (userId: string) => `igrow:workout:${userId}`;

function read(userId: string): Draft | null {
  if (!cache.has(userId)) {
    let d: Draft | null = null;
    try { d = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "null"); } catch { /* повреждённый черновик не мешает начать заново */ }
    cache.set(userId, d && Array.isArray(d.items) ? d : null);
  }
  return cache.get(userId)!;
}
export function writeDraft(userId: string, d: Draft | null) {
  cache.set(userId, d);
  try {
    if (d) localStorage.setItem(storageKey(userId), JSON.stringify(d));
    else localStorage.removeItem(storageKey(userId));
  } catch { /* хранилище недоступно: тренировка продолжится в памяти */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
/** undefined, пока страница не ожила в браузере */
export const useDraft = (userId: string) => useSyncExternalStore<Draft | null | undefined>(subscribe, () => read(userId), () => undefined);
