import { fmtDate } from "@/lib/dates";
import type { Cycle } from "@/lib/cycle";
import { count } from "@/lib/format";

export function PlanProgress({ cycle: c, deload }: { cycle: Cycle; deload: boolean }) {
  return (
    <section className="card mb-5" aria-label="Прогресс плана">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0"><p className="font-bold">Неделя {c.week} из {c.weeks}{deload && ", разгрузочная"}</p>
          <p className="mt-0.5 text-sm text-muted">{c.left ? `На этой неделе осталось: ${count(c.left, "тренировка", "тренировки", "тренировок")}` : "Тренировки этой недели позади"}</p></div>
        <p className="num flex-none text-5xl">{c.percent}%</p>
      </div>
      <div role="progressbar" aria-label="Пройдено плана" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100} className="mt-4 flex gap-1.5">
        {c.fill.map((f, i) => <span key={i} className="h-3 flex-1 overflow-hidden rounded-full bg-raised"><span className="block h-full origin-left rounded-full bg-accent" style={{ width: `${f * 100}%` }} /></span>)}
      </div>
      <p className="mt-3 text-sm text-muted">С {fmtDate(c.start)} в дневнике {count(c.logged, "тренировка", "тренировки", "тренировок")}</p>
    </section>
  );
}
