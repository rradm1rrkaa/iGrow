import type { Metadata } from "next";
import { Check, Sparkles } from "lucide-react";
import Link from "next/link";
import { activateProgram, createEmpty, createFromTemplate, deleteProgram } from "@/actions/programs";
import { Fold } from "@/components/collapse";
import { ActionButton } from "@/components/action-button";
import { PlanProgress } from "@/components/plan-progress";
import { TEMPLATES } from "@/data/templates";
import { cycleOf } from "@/lib/cycle";
import { WEEKDAYS_SHORT, weekdayOf } from "@/lib/dates";
import { count, fmt } from "@/lib/format";
import { phaseOn, repsLabel } from "@/lib/plan";
import { getPrograms, getWorkoutDates } from "@/lib/programs";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Программа" };

export default async function Page() {
  const profile = await requireProfile();
  const [all, dates] = await Promise.all([getPrograms(profile.userId), getWorkoutDates(profile.userId)]);
  const active = all.find((p) => p.active);
  const others = all.filter((p) => !p.active);
  const today = weekdayOf(profile.today);
  const cycle = active ? cycleOf(active.days, dates, profile.deloadFrom, profile.today) : null;
  return (
    <div className="space-y-10">
      {active ? (
        <section>
          <h1 className="h1">{active.name}</h1>
          <p className="mb-4 mt-1 text-muted">Активная программа</p>
          <Link href={`/program/${active.id}`} className="btn btn-main mb-5 w-full">Изменить программу</Link>
          {cycle && <div className="mb-5"><PlanProgress cycle={cycle} deload={phaseOn(profile, profile.today) === "deload"} /></div>}
          {active.days.length === 0 && <p className="card">В программе пока нет дней. Нажмите «Изменить программу» и добавьте первый.</p>}
          <ul className="space-y-3">
            {active.days.map((d) => (
              <li key={d.weekday}>
                <Fold initial={d.weekday === today} summary={
                  <span className="flex items-center gap-4">
                    <span className={`num grid size-12 flex-none place-items-center rounded-2xl text-2xl ${d.weekday === today ? "bg-accent text-on-accent" : "bg-raised"}`}>{WEEKDAYS_SHORT[d.weekday - 1]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-bold">{d.name}</span>
                      <span className="text-sm text-muted">{count(d.items.length, "упражнение", "упражнения", "упражнений")}{d.weekday === today && ", сегодня"}{cycle?.status[d.weekday] === "done" ? ", выполнено" : cycle?.status[d.weekday] === "missed" ? ", не записана" : ""}</span>
                    </span>
                    {cycle?.status[d.weekday] === "done" && <span className="grid size-8 flex-none place-items-center rounded-full bg-up text-surface"><Check size={20} strokeWidth={3} aria-hidden /></span>}
                  </span>}>
                  <ul className="divide-y divide-line">
                    {d.items.map((i) => (
                      <li key={i.exerciseId} className="flex items-baseline justify-between gap-3 py-2.5">
                        <Link href={`/exercises/${i.exerciseId}`} className="underline decoration-line underline-offset-4">{i.name}</Link>
                        <span className="num flex-none text-xl">{i.sets}×{repsLabel(i)}{i.weight !== null && <span className="text-muted"> {fmt(i.weight, 2)} кг</span>}</span>
                      </li>
                    ))}
                  </ul>
                  {d.items.length > 0 && !profile.frozenSince && <Link href={`/workout?day=${d.weekday}`} className="btn mt-3 w-full">Начать эту тренировку</Link>}
                </Fold>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <header>
          <h1 className="h1">Выберите программу</h1>
          <p className="mt-2 text-muted">Шаблон скопируется к вам, и его можно менять как угодно.</p>
        </header>
      )}

      {others.length > 0 && (
        <section>
          <h2 className="h2 mb-3">Другие мои программы</h2>
          <ul className="space-y-3">
            {others.map((p) => (
              <li key={p.id} className="card">
                <p className="break-words font-bold">{p.name}</p>
                <p className="mb-4 text-sm text-muted">{count(p.days.length, "день", "дня", "дней")} в неделю</p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton className="btn btn-sm btn-main" action={activateProgram.bind(null, p.id)}>Сделать активной</ActionButton>
                  <Link href={`/program/${p.id}`} className="btn btn-sm">Изменить</Link>
                  <ActionButton className="btn btn-sm btn-danger" action={deleteProgram.bind(null, p.id)}
                    confirm={{ title: "Удалить программу?", text: `«${p.name}» удалится навсегда. История тренировок останется.`, yes: "Удалить" }}>Удалить</ActionButton>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="h2 mb-3">{active ? "Начать по другому шаблону" : "Шаблоны"}</h2>
        <ul className="space-y-3">
          {TEMPLATES.map((t) => (
            <li key={t.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold">{t.name}</h3>
                <span className="num flex-none text-2xl text-accent-ink">{count(t.days.length, "день", "дня", "дней")}</span>
              </div>
              <p className="mt-1 text-muted">{t.about}</p>
              <p className="my-4 flex flex-wrap gap-1.5" aria-label="Дни тренировок">
                {WEEKDAYS_SHORT.map((d, i) => (
                  <span key={d} className={`grid size-9 place-items-center rounded-xl text-sm font-semibold ${t.days.some((x) => x.weekday === i + 1) ? "bg-accent text-on-accent" : "bg-raised text-muted"}`}>{d}</span>
                ))}
              </p>
              <ActionButton className="btn w-full" action={createFromTemplate.bind(null, t.id)}>Выбрать эту программу</ActionButton>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-2">
          <Link href="/program/ai" className="btn btn-main w-full"><Sparkles size={20} aria-hidden />Собрать с ИИ-тренером</Link>
          <ActionButton className="btn w-full" action={createEmpty}>Создать с нуля</ActionButton>
        </div>
      </section>
    </div>
  );
}
