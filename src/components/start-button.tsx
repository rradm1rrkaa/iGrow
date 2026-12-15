"use client";
import Link from "next/link";
import { useDraft } from "./draft";

/** «Начать» превращается в «Продолжить», если есть незавершённый черновик. */
export function StartButton({ userId, fallback = true }: { userId: string; fallback?: boolean }) {
  const draft = useDraft(userId);
  if (!draft && !fallback) return null;
  return <Link href="/workout" className="btn btn-main !min-h-14 w-full text-lg">{draft ? `Продолжить: ${draft.name}` : "Начать"}</Link>;
}
