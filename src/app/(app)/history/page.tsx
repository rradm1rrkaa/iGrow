import type { Metadata } from "next";
import Link from "next/link";
import { setLabel } from "@/lib/progress";
import { fmtDate } from "@/lib/dates";
import { count, fmt, fmtDuration } from "@/lib/format";
import { requireProfile } from "@/lib/session";
import { getWorkouts } from "@/lib/workouts";

export const metadata: Metadata = { title: "История" };

export default async function Page() {
  const { userId } = await requireProfile();
  const all = await getWorkouts(userId);
  return (
    <>
      <h1 className="h1 mb-4">История</h1>
      <Link href="/history/new" className="btn btn-main w-full">Внести тренировку задним числом</Link>
      {all.length === 0 && <p className="card mt-4">Здесь появятся завершённые тренировки. Начните сегодняшнюю с главной или внесите прошедшую.</p>}
      <ul className="mt-5 space-y-3">
        {all.map((w) => (
          <li key={w.id} className="card">
            <details>
              <summary className="list-none">
                <span className="flex items-baseline justify-between gap-3"><b>{w.name}</b><span className="flex-none text-muted">{fmtDate(w.date)}</span></span>
                <span className="mt-1 block text-sm text-muted">
                  {count(w.setCount, "подход", "подхода", "подходов")}, {fmt(w.volume, 0)} кг{w.durationSec ? `, ${fmtDuration(w.durationSec)}` : ""}{w.mode === "deload" ? ", разгрузка" : w.mode === "rehab" ? ", восстановление" : ""}
                </span>
              </summary>
              <ul className="mt-4 divide-y divide-line">
                {w.items.map((i) => <li key={i.exerciseId} className="py-2"><span className="block">{i.name}</span><span className="num text-xl text-muted">{i.sets.map((s) => setLabel(s, i.kind)).join(", ")}</span></li>)}
              </ul>
              <Link href={`/history/${w.id}`} className="btn mt-3 w-full">Изменить или удалить</Link>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
