"use client";
import Link from "next/link";
import { useState } from "react";
import { fmtDate } from "@/lib/dates";
import { fmt } from "@/lib/format";
import { setLabel, unitOf } from "@/lib/progress";
import type { ExerciseProgress } from "@/lib/progress-data";
import { ChangeBadge } from "./change-badge";
import { TrendChart } from "./trend-chart";

export function ProgressView({ items }: { items: ExerciseProgress[] }) {
  const [id, setId] = useState(items.find((i) => i.latest)?.id ?? items[0].id);
  const e = items.find((i) => i.id === id) ?? items[0];
  const points = e.points.filter((p) => p.value > 0);
  const last = e.points.at(-1)!;
  return (
    <section>
      <h2 className="h2 mb-3">Рабочие веса</h2>
      <label className="sr-only" htmlFor="exercise">Упражнение</label>
      <select id="exercise" className="input mb-3 font-bold" value={e.id} onChange={(x) => setId(x.target.value)}>
        {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
      <div className="card">
        <div className="mb-3 flex items-end justify-between gap-3">
          <p className="num text-6xl">{last.value ? fmt(last.value, 2) : "–"}<span className="text-2xl text-muted"> {unitOf(e.kind)}</span></p>
          <ChangeBadge change={last.change} />
        </div>
        {points.length > 0 && <TrendChart points={points.map((p) => ({ date: p.date, value: p.value, note: p.change.kind === "easy" ? p.change.text : undefined, easy: p.change.kind === "easy" }))} unit={unitOf(e.kind)} label={e.name} />}
        <ul className="mt-2 divide-y divide-line">
          {[...e.points].reverse().slice(0, 4).map((p) => (
            <li key={p.workoutId} className="flex items-baseline justify-between gap-3 py-2.5">
              <span><span className="block text-sm text-muted">{fmtDate(p.date)}</span><span className="num text-xl">{p.sets.map((s) => setLabel(s, e.kind)).join(", ")}</span></span>
              <ChangeBadge change={p.change} />
            </li>
          ))}
        </ul>
        <Link href={`/progress/${e.id}`} className="btn mt-3 w-full">Вся история упражнения</Link>
      </div>
    </section>
  );
}
