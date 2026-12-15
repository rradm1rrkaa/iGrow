"use client";
import Link from "next/link";
import { useDraft } from "./draft";

/** «Начать» превращается в «Продолжить», если есть незавершённый черновик. */
export function StartButton({ userId, fallback = true, again }: { userId: string; fallback?: boolean; again?: boolean }) {
  const draft = useDraft(userId);
  if (!draft && !fallback) return null;
  return <Link href="/workout" className={`btn !min-h-14 w-full text-lg ${again && !draft ? "" : "btn-main"}`}>{draft ? `Продолжить: ${draft.name}` : again ? "Начать ещё раз" : "Начать"}</Link>;
}
