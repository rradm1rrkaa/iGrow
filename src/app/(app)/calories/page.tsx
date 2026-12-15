import { and, asc, eq, isNull, or } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BodyFigure } from "@/components/body-figure";
import { FoodDiary } from "@/components/food-diary";
import { db } from "@/db";
import { foodLogs, foods } from "@/db/schema";
import { addDays, fmtDate, isDate } from "@/lib/dates";
import { fmt } from "@/lib/format";
import { bmiOf, dailyNorm, sumMacros } from "@/lib/nutrition";
import { ACTIVITY, GOALS } from "@/lib/profile";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Калории" };

export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const p = await requireProfile();
  const asked = (await searchParams).date;
  const date = isDate(asked) && asked <= p.today ? asked : p.today;
  const [logs, list] = await Promise.all([
    db.select().from(foodLogs).where(and(eq(foodLogs.userId, p.userId), eq(foodLogs.date, date))),
    db.select().from(foods).where(or(isNull(foods.userId), eq(foods.userId, p.userId))).orderBy(asc(foods.name)),
  ]);
  const norm = dailyNorm(p), eaten = sumMacros(logs), left = norm.kcal - eaten.kcal, bmi = bmiOf(p);
  const macros = [["Белки", eaten.protein, norm.protein], ["Жиры", eaten.fat, norm.fat], ["Углеводы", eaten.carbs, norm.carbs]] as const;
  return (
    <div className="space-y-7">
      <header className="flex items-center justify-between gap-2">
        <h1 className="h1">Калории</h1>
        <div className="flex items-center">
          <Link href={`?date=${addDays(date, -1)}`} className="icon-btn" aria-label="Предыдущий день"><ChevronLeft size={24} aria-hidden /></Link>
          <span className="min-w-24 text-center font-bold">{date === p.today ? "Сегодня" : fmtDate(date)}</span>
          {date < p.today ? <Link href={`?date=${addDays(date, 1)}`} className="icon-btn" aria-label="Следующий день"><ChevronRight size={24} aria-hidden /></Link> : <span className="w-11" />}
        </div>
      </header>

      <section className="card">
        <p className="text-muted">{left >= 0 ? "Осталось до нормы" : "Выше нормы на"}</p>
        <p className="num mt-2 text-8xl">{fmt(Math.abs(left), 0)}<span className="text-3xl text-muted"> ккал</span></p>
        <Bar value={eaten.kcal} max={norm.kcal} label="Калории" />
        <p className="mt-2 text-sm text-muted">Съедено {fmt(eaten.kcal, 0)} из {fmt(norm.kcal, 0)}</p>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {macros.map(([label, a, b]) => (
            <div key={label}><p className="text-sm text-muted">{label}</p><p className="num mt-1.5 text-3xl">{fmt(a, 0)}<span className="text-lg text-muted"> / {b} г</span></p><Bar value={a} max={b} label={label} /></div>
          ))}
        </div>
      </section>

      <FoodDiary date={date} foods={list} logs={logs} />

      <section>
        <h2 className="h2 mb-3">Ваша норма</h2>
        <div className="card">
          <BodyFigure heightCm={p.heightCm} bmi={bmi} sex={p.sex} />
          <dl className="mt-4 grid grid-cols-3 gap-3">
            {([["Рост", `${fmt(p.heightCm)} см`], ["Вес", `${fmt(p.weightKg)} кг`], ["ИМТ", fmt(bmi)]] as const).map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="num mt-1.5 text-3xl">{v}</dd></div>)}
          </dl>
          <p className="mt-4 text-sm text-muted">Фигура условная. ИМТ учитывает только рост и вес и не отличает мышцы от жира.</p>
        </div>
        <p className="mt-4 text-sm text-muted">Расчёт по формуле Миффлина — Сан Жеора: обмен в покое {fmt(norm.bmr, 0)} ккал, активность «{ACTIVITY[p.activity].label.toLowerCase()}», цель «{GOALS[p.goal].label.toLowerCase()}». Это ориентир, а не назначение врача.</p>
        <Link href="/profile#data" scroll={false} className="btn mt-4 w-full">Изменить данные</Link>
      </section>
    </div>
  );
}

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const part = max ? Math.min(1, value / max) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(part * 100)} aria-valuemin={0} aria-valuemax={100} className="mt-3 h-2 overflow-hidden rounded-full bg-raised">
      <div className="h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${part})` }} />
    </div>
  );
}
