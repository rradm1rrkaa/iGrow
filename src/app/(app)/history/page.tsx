import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { Fold } from "@/components/collapse";
import { setLabel } from "@/lib/progress";
import { fmtDate } from "@/lib/dates";
import { count, fmt, fmtDuration } from "@/lib/format";
import { requireProfile } from "@/lib/session";
import { getWorkouts } from "@/lib/workouts";

export const metadata: Metadata = { title: "История" };

const Note = ({ text }: { text?: string }) => (text ? <span className="mt-1 flex gap-2 text-sm text-muted"><MessageSquare size={15} className="mt-0.5 flex-none" aria-hidden /><span className="min-w-0 break-words">{text}</span></span> : null);

export default async function Page() {
  const { userId } = await requireProfile();
  const all = await getWorkouts(userId);
  return (
    <>
      <BackLink href="/progress">Прогресс</BackLink>
      <h1 className="h1 mb-4">История</h1>
      <Link href="/history/new" className="btn btn-main w-full">Внести тренировку задним числом</Link>
      {all.length === 0 && <p className="card mt-4">Здесь появятся завершённые тренировки. Начните сегодняшнюю с главной или внесите прошедшую.</p>}
      <ul className="mt-5 space-y-3">
        {all.map((w) => (
          <li key={w.id}>
            <Fold summary={<>
                <span className="flex items-baseline justify-between gap-3"><b className="min-w-0 break-words">{w.name}</b><span className="flex-none text-muted">{fmtDate(w.date)}</span></span>
                <span className="mt-1 block text-sm text-muted">
                  {count(w.setCount, "подход", "подхода", "подходов")}, {fmt(w.volume, 0)} кг{w.durationSec ? `, ${fmtDuration(w.durationSec)}` : ""}{w.mode === "deload" ? ", разгрузка" : w.mode === "rehab" ? ", восстановление" : ""}{w.notes.length > 0 && `, ${count(w.notes.length, "комментарий", "комментария", "комментариев")}`}
                </span>
              </>}>
              <ul className="divide-y divide-line">
                {w.items.map((i) => <li key={i.exerciseId} className="py-2"><span className="block">{i.name}</span><span className="num text-xl text-muted">{i.sets.map((s) => setLabel(s, i.kind)).join(", ")}</span><Note text={w.notes.find((n) => n.exerciseId === i.exerciseId)?.text} /></li>)}
                {w.notes.filter((n) => !w.items.some((i) => i.exerciseId === n.exerciseId)).map((n) => <li key={n.exerciseId} className="py-2"><span className="block">{n.name}: пропущено</span><Note text={n.text} /></li>)}
              </ul>
              <Link href={`/history/${w.id}`} className="btn mt-3 w-full">Изменить или удалить</Link>
            </Fold>
          </li>
        ))}
      </ul>
    </>
  );
}
