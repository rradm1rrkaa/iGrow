"use client";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fmtDate } from "@/lib/dates";
import type { ExerciseLite } from "@/lib/exercises";
import { fmt } from "@/lib/format";
import { setLabel, unitOf } from "@/lib/progress";
import type { ExerciseProgress } from "@/lib/progress-data";
import { ChangeBadge } from "./change-badge";
import { ExercisePicker } from "./exercise-picker";
import { TrendChart } from "./trend-chart";

export function ProgressView({ items, exercises }: { items: ExerciseProgress[]; exercises: ExerciseLite[] }) {
  const [choosing, setChoosing] = useState(false);
  const [id, setId] = useState(items.find((i) => i.latest)?.id ?? items[0].id);
  const e = items.find((i) => i.id === id) ?? items[0];
  const points = e.points.filter((p) => p.value > 0);
  const last = e.points.at(-1)!;
  return (
    <section>
      <h2 className="h2 mb-3">Рабочие веса</h2>
      <button type="button" className="input mb-3 flex items-center justify-between gap-3 text-left font-bold" onClick={() => setChoosing(true)} aria-label={`Упражнение: ${e.name}. Выбрать другое`}>
        {e.name}<ChevronDown size={20} className="flex-none text-muted" aria-hidden />
      </button>
      {choosing && <ExercisePicker title="Чей прогресс показать" items={exercises} onClose={() => setChoosing(false)} onPick={(x) => { setId(x.id); setChoosing(false); }} />}
      <div key={e.id} className="card appear">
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
