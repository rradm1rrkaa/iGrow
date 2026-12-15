import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChangeBadge } from "@/components/change-badge";
import { TrendChart } from "@/components/trend-chart";
import { fmtDate } from "@/lib/dates";
import { getExercise } from "@/lib/exercises";
import { bestOf, setLabel, unitOf } from "@/lib/progress";
import { getProgress, PERIODS, since } from "@/lib/progress-data";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "История упражнения" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ period?: string }> }) {
  const profile = await requireProfile();
  const { id } = await params;
  const { period = "all" } = await searchParams;
  const e = await getExercise(id);
  if (!e) notFound();
  const all = (await getProgress(profile.userId)).find((x) => x.id === id)?.points ?? [];
  const points = all.filter((p) => p.date >= since(period, profile.today));
  const best = bestOf(all, e.kind);
  const drawn = points.filter((p) => p.value > 0);
  return (
    <div>
      <Link href="/progress" className="btn btn-sm mb-3 !bg-transparent !pl-0 text-muted"><ChevronLeft size={20} aria-hidden />Прогресс</Link>
      <h1 className="h1">{e.name}</h1>
      {!all.length ? (
        <div className="card mt-5">
          <p className="mb-4">По этому упражнению ещё нет записей. Выполните его в тренировке, и здесь появятся все подходы и график.</p>
          <Link href={`/exercises/${id}`} className="btn w-full">Техника упражнения</Link>
        </div>
      ) : (
        <>
          {best && <div className="mt-5"><p className="text-muted">Лучший результат, {fmtDate(best.date)}</p><p className="num mt-2 text-7xl text-accent-ink">{setLabel(best.set, e.kind)}</p></div>}
          <nav className="my-5 flex gap-2" aria-label="Период">
            {PERIODS.map(([pid, label]) => <Link key={pid} href={`?period=${pid}`} replace scroll={false} aria-current={period === pid || undefined} className="chip">{label}</Link>)}
          </nav>
          {!points.length ? <p className="card">За этот период записей нет.</p> : (
            <>
              {drawn.length > 0 && <div className="card"><TrendChart points={drawn.map((p) => ({ date: p.date, value: p.value, easy: p.change.kind === "easy", note: p.change.kind === "easy" ? p.change.text : undefined }))} unit={unitOf(e.kind)} label={e.name} /></div>}
              <ul className="mt-5 space-y-3">
                {[...points].reverse().map((p) => (
                  <li key={p.workoutId} className="card">
                    <div className="mb-3 flex items-baseline justify-between gap-3"><Link href={`/history/${p.workoutId}`} className="font-bold underline decoration-line underline-offset-4">{fmtDate(p.date)}</Link><ChangeBadge change={p.change} /></div>
                    <ol className="flex flex-wrap gap-x-5 gap-y-2">
                      {p.sets.map((s, i) => <li key={i}><span className="num text-3xl">{setLabel(s, e.kind)}</span>{s.rir && <span className="ml-1.5 text-sm text-muted">RIR {s.rir}</span>}</li>)}
                    </ol>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
