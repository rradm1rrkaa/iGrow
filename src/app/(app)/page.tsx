import { HeartPulse } from "lucide-react";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { ChangeBadge } from "@/components/change-badge";
import { PlanProgress } from "@/components/plan-progress";
import { Phrase } from "@/components/phrase";
import { StartButton } from "@/components/start-button";
import { db } from "@/db";
import { foodLogs } from "@/db/schema";
import { cycleOf } from "@/lib/cycle";
import { getQuests } from "@/lib/coins";
import { isHoliday } from "@/lib/themes";
import { itemOf } from "@/data/shop";
import { diffDays, fmtDate, mondayOf, WEEKDAYS, weekdayOf } from "@/lib/dates";
import { count, fmt, plural } from "@/lib/format";
import { dailyNorm, sumMacros } from "@/lib/nutrition";
import { nextWorkout, PHASES, phaseOn, planFor, repsLabel, type DayPlan } from "@/lib/plan";
import { getPlanContext, getWorkoutDates } from "@/lib/programs";
import { setLabel } from "@/lib/progress";
import { getProgress } from "@/lib/progress-data";

export default async function Page() {
  const { profile: p, program, logs } = await getPlanContext();
  const [progress, dates, quests, food] = await Promise.all([
    getProgress(p.userId),
    getWorkoutDates(p.userId),
    getQuests(p),
    db.select().from(foodLogs).where(and(eq(foodLogs.userId, p.userId), eq(foodLogs.date, p.today))),
  ]);
  const days = program?.days ?? [];
  const plan = planFor(days, p, logs, p.today);
  const next = nextWorkout(days, p, logs, p.today);
  const points = progress.flatMap((e) => e.points.map((x) => ({ ...x, name: e.name, kind: e.kind, id: e.id })));
  const monday = mondayOf(p.today);
  const week = new Set(points.filter((x) => x.date >= monday).map((x) => x.workoutId)).size;
  const doneToday = points.some((x) => x.date === p.today);
  const record = points.filter((x) => x.change.kind === "up" || x.change.kind === "reps").sort((a, b) => b.date.localeCompare(a.date))[0];
  const norm = dailyNorm(p), eaten = sumMacros(food);

  const cycle = program ? cycleOf(program.days, dates, p.deloadFrom, p.today) : null;
  const title = itemOf(p.equipped.title);
  const daily = quests.filter((q) => q.group === "day"), ready = quests.filter((q) => q.done && !q.claimed).length;
  const toNewYear = diffDays(p.today, `${Number(p.today.slice(0, 4)) + 1}-01-01`);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="h1 !text-5xl">Привет, {p.name}</h1>
        {title && <p className="mt-1 font-bold text-accent-ink">{title.name}</p>}
        <Phrase />
        {isHoliday() && <p className="mt-2 font-bold text-accent-ink">{toNewYear <= 31 ? `До Нового года ${count(toNewYear, "день", "дня", "дней")}. Встретим его сильнее!` : "С Новым годом! Пусть веса растут"}</p>}
      </header>

      {!program ? (
        <section className="card">
          <h2 className="h2">Начните с программы</h2>
          <p className="my-3 text-muted">Выберите готовый шаблон или соберите свой. Тренировка на день появится здесь.</p>
          <Link href="/program" className="btn btn-main w-full">Выбрать программу</Link>
        </section>
      ) : plan.kind === "frozen" ? (
        <section className="card">
          <h2 className="h2">Программа на паузе</h2>
          <p className="my-3 text-muted">Выздоравливайте. Пропуски не считаются, навёрстывать ничего не нужно.</p>
          <Link href="/wellbeing" className="btn btn-main w-full">Мне лучше</Link>
        </section>
      ) : plan.kind === "workout" ? (
        <section className="card">
          <p className="text-muted">{doneToday ? "Сегодня уже тренировались" : "Тренировка на сегодня"}</p>
          <h2 className="h1 mt-1">{plan.name}</h2>
          {plan.phase !== "normal" && <p className="mt-2"><b>{PHASES[plan.phase].label}.</b> <span className="text-muted">{PHASES[plan.phase].about}</span></p>}
          {plan.notes.map((n) => <p key={n} className="mt-2 text-muted">{n}</p>)}
          <ul className="my-4 divide-y divide-line">
            {plan.items.slice(0, 4).map((i) => <li key={i.exerciseId} className="flex items-baseline justify-between gap-3 py-2.5"><span>{i.name}</span><span className="num flex-none text-2xl">{i.sets}×{repsLabel(i)}</span></li>)}
            {plan.items.length > 4 && <li className="py-2.5 text-muted">и ещё {count(plan.items.length - 4, "упражнение", "упражнения", "упражнений")}</li>}
          </ul>
          <StartButton userId={p.userId} again={doneToday} />
          <Link href="/program" className="btn mt-2 w-full">Посмотреть</Link>
        </section>
      ) : (
        <section className="card">
          <p className="text-muted">Сегодня</p>
          <h2 className="h1 mt-1">День отдыха</h2>
          {plan.notes.map((n) => <p key={n} className="mt-2 text-muted">{n}</p>)}
          {next ? <NextUp plan={next} today={p.today} /> : <p className="my-3 text-muted">В программе пока нет тренировок. Добавьте дни в конструкторе.</p>}
          <StartButton userId={p.userId} fallback={false} />
          <Link href="/program" className="btn mt-2 w-full">Открыть программу</Link>
        </section>
      )}

      {cycle && <PlanProgress cycle={cycle} deload={phaseOn(p, p.today) === "deload"} />}

      <Link href="/shop" className="card flex items-center justify-between gap-4">
        <span><b className="block">Задания дня</b><span className="text-sm text-muted">{ready ? "Награда ждёт, заберите гирьки" : "Выполняйте и получайте гирьки"}</span></span>
        <span className="num flex-none text-5xl">{daily.filter((q) => q.done).length}/{daily.length}</span>
      </Link>

      <section aria-label="Сводка" className="grid grid-cols-2 gap-3">
        <Link href="/history" className="card !p-4"><span className="num block text-6xl">{week}</span><span className="mt-2 block text-sm text-muted">{plural(week, "тренировка", "тренировки", "тренировок")} на этой неделе</span></Link>
        <Link href="/progress" className="card !p-4"><span className="num block text-6xl">{fmt(p.weightKg)}</span><span className="mt-2 block text-sm text-muted">кг, вес тела</span></Link>
        <Link href="/calories" className="card col-span-2 !p-4">
          <span className="flex items-baseline justify-between gap-3"><span className="num text-6xl">{fmt(eaten.kcal, 0)}</span><span className="text-muted">из {fmt(norm.kcal, 0)} ккал</span></span>
          <span className="mt-3 grid grid-cols-3 gap-2 text-sm text-muted">
            {([["Белки", eaten.protein, norm.protein], ["Жиры", eaten.fat, norm.fat], ["Углеводы", eaten.carbs, norm.carbs]] as const).map(([l, a, b]) => <span key={l}>{l}<b className="block text-base text-text">{fmt(a, 0)} / {b} г</b></span>)}
          </span>
        </Link>
        <Link href={record ? `/progress/${record.id}` : "/progress"} className="card col-span-2 !p-4">
          {record ? (
            <>
              <span className="text-sm text-muted">Последний прогресс, {fmtDate(record.date)}</span>
              <span className="mt-1 flex items-baseline justify-between gap-3"><b>{record.name}</b><ChangeBadge change={record.change} /></span>
              <span className="num mt-2 block text-3xl">{record.sets.map((s) => setLabel(s, record.kind)).join(", ")}</span>
            </>
          ) : <span className="text-muted">Прогресс появится после второй тренировки с тем же упражнением.</span>}
        </Link>
      </section>

      <Link href="/wellbeing" className="btn !min-h-14 w-full"><HeartPulse size={22} aria-hidden />Как самочувствие?</Link>
    </div>
  );
}

function NextUp({ plan, today }: { plan: DayPlan; today: string }) {
  const n = diffDays(today, plan.date);
  return <p className="my-4">Следующая: <b>{plan.name}</b>, {n === 1 ? "завтра" : n === 2 ? "послезавтра" : `${WEEKDAYS[weekdayOf(plan.date) - 1].toLowerCase()}, ${fmtDate(plan.date)}`}</p>;
}
