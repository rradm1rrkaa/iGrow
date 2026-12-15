import type { Metadata } from "next";
import Link from "next/link";
import { BodyWeight } from "@/components/body-weight";
import { ProgressView } from "@/components/progress-view";
import { getBodyWeights, getProgress } from "@/lib/progress-data";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Прогресс" };

export default async function Page() {
  const p = await requireProfile();
  const [items, weights] = await Promise.all([getProgress(p.userId), getBodyWeights(p.userId)]);
  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1 mb-4">Прогресс</h1>
        <div className="grid grid-cols-2 gap-2">
          <Link href="/history" className="btn">История</Link>
          <Link href="/history/new" className="btn !px-2">Внести прошлую</Link>
        </div>
      </div>
      {items.length ? <ProgressView items={items} /> : (
        <section className="card">
          <h2 className="h2">Графиков пока нет</h2>
          <p className="my-3 text-muted">Завершите первую тренировку, и здесь появится график рабочих весов.</p>
          <Link href="/workout" className="btn btn-main w-full">К тренировке</Link>
        </section>
      )}
      <BodyWeight key={p.weightKg} rows={weights} today={p.today} current={p.weightKg} />
    </div>
  );
}
