"use client";
import { Check, ChevronLeft, MessageSquare, TimerIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { saveWorkout, type Summary } from "@/actions/workouts";
import { fmtDate, fmtShort } from "@/lib/dates";
import type { ExerciseLite } from "@/lib/exercises";
import { count, fmt, fmtDuration } from "@/lib/format";
import { modeOf, PHASES, repsLabel, type DayPlan, type PlanItem } from "@/lib/plan";
import type { LastTime } from "@/lib/workouts";
import { Barbell } from "./barbell";
import { useDraft, writeDraft, type Draft, type DraftItem, type SetRow } from "./draft";
import { ExercisePicker } from "./exercise-picker";
import { NoteSheet } from "./note-sheet";
import { ExercisePhoto } from "./exercise-photo";
import { RestTimer, startTimer, unlockSound } from "./rest-timer";
import { SetSheet } from "./set-sheet";
import { Confirm, Sheet } from "./sheet";

const total = (i: DraftItem) => (i.skipped ? i.done.length : Math.max(i.sets, i.done.length));
const finished = (i: DraftItem) => i.skipped || i.done.length >= i.sets;
export const setText = (s: SetRow, kind: string) => (kind === "time" ? `${s.reps} с` : s.weight ? `${fmt(s.weight, 2)}×${s.reps}` : `${s.reps}`);

export function ActiveWorkout({ userId, plan, exercises, last }: { userId: string; plan: DayPlan; exercises: ExerciseLite[]; last: Record<string, LastTime> }) {
  const draft = useDraft(userId);
  const [sheet, setSheet] = useState<null | "set" | "replace" | "add" | "finish" | "cancel" | "note" | { edit: number }>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<(Summary & { duration: number; name: string }) | null>(null);
  const [busy, start] = useTransition();
  const running = !!draft;

  // Пока идёт тренировка, экран не гаснет (если браузер умеет)
  useEffect(() => {
    if (!running || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    const ask = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {}); };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => { gone = true; document.removeEventListener("visibilitychange", ask); void lock?.release(); };
  }, [running]);

  if (result) return <Done {...result} />;
  if (draft === undefined) return <p className="py-10 text-muted" role="status">Открываем тренировку</p>;
  // Во время болезни не даём продолжать и начатое: черновик дождётся «Мне лучше»
  if (plan.kind === "frozen") return <Nothing plan={plan} hasDraft={!!draft} />;
  const toItem = (i: PlanItem, n: number): DraftItem => ({ ...i, key: `${i.exerciseId}-${n}-${Date.now()}`, skipped: false, done: [], last: last[i.exerciseId] ?? null });

  if (!draft) {
    if (plan.kind !== "workout") return <Nothing plan={plan} />;
    const begin = () => { unlockSound(); writeDraft(userId, { id: crypto.randomUUID(), date: plan.date, name: plan.name, phase: plan.phase, startedAt: Date.now(), current: 0, items: plan.items.map(toItem), timer: null }); };
    return (
      <div className="flex min-h-[calc(100dvh-3rem)] flex-col">
        <Link href="/" className="btn btn-sm self-start !bg-transparent !pl-0 text-muted"><ChevronLeft size={20} aria-hidden />На главную</Link>
        <h1 className="h1 mt-3 !text-5xl">{plan.name}</h1>
        {plan.phase !== "normal" && <p className="card mt-4"><b>{PHASES[plan.phase].label}.</b> {PHASES[plan.phase].about}</p>}
        {plan.notes.map((n) => <p key={n} className="mt-3 text-muted">{n}</p>)}
        <ul className="my-5 flex-1 divide-y divide-line">
          {plan.items.map((i) => (
            <li key={i.exerciseId} className="flex items-baseline justify-between gap-3 py-3"><span>{i.name}</span><span className="num flex-none text-2xl">{i.sets}×{repsLabel(i)}</span></li>
          ))}
        </ul>
        <button type="button" className="btn btn-main sticky bottom-4 !min-h-16 w-full text-xl" onClick={begin}>Начать</button>
      </div>
    );
  }

  const d: Draft = draft;
  const set = (patch: Partial<Draft>) => writeDraft(userId, { ...d, ...patch });
  const item = d.items[d.current];
  const patchItem = (patch: Partial<DraftItem>, more: Partial<Draft> = {}) => set({ items: d.items.map((i, n) => (n === d.current ? { ...i, ...patch } : i)), ...more });
  const doneSets = d.items.reduce((a, i) => a + i.done.length, 0), allSets = d.items.reduce((a, i) => a + total(i), 0);
  const percent = allSets ? Math.round((doneSets / allSets) * 100) : 0;
  const nextOpen = (items: DraftItem[]) => { for (let n = 1; n <= items.length; n++) { const i = (d.current + n) % items.length; if (!finished(items[i])) return i; } return d.current; };

  const scale = PHASES[d.phase].weight;
  const suggestWeight = (i: DraftItem, n: number) => {
    if (i.done.length) return i.done[Math.min(n, i.done.length) - 1]?.weight ?? i.done.at(-1)!.weight;
    const before = i.last?.sets[n]?.weight ?? i.last?.sets.at(-1)?.weight ?? null;
    if (d.phase === "normal") return before ?? i.weight;
    return i.weight ?? (before === null ? null : Math.round((before * scale) / i.step) * i.step);
  };
  const planWeight = item.weight ?? suggestWeight({ ...item, done: [] }, 0);
  const initialSet = (): SetRow => {
    const n = item.done.length, before = item.last?.sets[n] ?? item.last?.sets.at(-1);
    return { weight: suggestWeight(item, n), reps: before?.reps ?? item.repsMax, rir: null };
  };
  function record(s: SetRow) {
    unlockSound();
    const items = d.items.map((i, n) => (n === d.current ? { ...i, done: [...i.done, s], sets: Math.max(i.sets, i.done.length + 1) } : i));
    const left = items.some((i) => !finished(i));
    set({ items, timer: left ? startTimer(item.restSec) : null, current: finished(items[d.current]) ? nextOpen(items) : d.current });
    setSheet(null);
    scrollTo({ top: 0 });
  }
  const fromBase = (e: ExerciseLite, base: Pick<PlanItem, "sets" | "repsMin" | "repsMax" | "rir" | "restSec">): DraftItem =>
    toItem({ ...base, exerciseId: e.id, name: e.name, muscle: e.muscle, kind: e.kind, step: e.step, photo: e.photos[0] ?? null, photo2: e.photos[1] ?? null, equipment: e.equipment, weight: null }, d.items.length);
  function pick(e: ExerciseLite) {
    if (sheet === "replace") {
      const same = (e.kind === "time") === (item.kind === "time");
      const next = fromBase(e, same ? item : { ...item, repsMin: e.kind === "time" ? 30 : 8, repsMax: e.kind === "time" ? 60 : 12 });
      // Записанные подходы остаются за старым упражнением, новое встаёт следом
      if (item.done.length || item.note) set({ items: [...d.items.slice(0, d.current), { ...item, skipped: true }, { ...next, sets: Math.max(1, item.sets - item.done.length) }, ...d.items.slice(d.current + 1)], current: d.current + 1 });
      else set({ items: d.items.map((i, n) => (n === d.current ? next : i)) });
    } else {
      const timed = e.kind === "time";
      set({ items: [...d.items, fromBase(e, { sets: 3, repsMin: timed ? 30 : 8, repsMax: timed ? 60 : 12, rir: "2", restSec: 120 })], current: d.items.length });
    }
    setSheet(null);
  }
  const finish = () => start(async () => {
    setError("");
    const duration = Math.min(43200, Math.round((Date.now() - d.startedAt) / 1000));
    try {
      const res = await saveWorkout({
        id: d.id, name: d.name, date: d.date, durationSec: duration, mode: modeOf(d.phase), light: d.phase === "light",
        items: d.items.filter((i) => i.done.length).map((i) => ({ exerciseId: i.exerciseId, sets: i.done })),
        notes: d.items.filter((i) => i.note).map((i) => ({ exerciseId: i.exerciseId, text: i.note! })),
      });
      if (res.error || !res.summary) return setError(res.error ?? "Не удалось сохранить");
      setResult({ ...res.summary, duration, name: d.name });
      writeDraft(userId, null);
    } catch { setError("Нет связи. Тренировка сохранена на телефоне, повторите, когда появится интернет."); }
  });

  return (
    <div>
      <header className="sticky top-[var(--sat)] z-10 -mx-4 bg-bg px-4 pb-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="icon-btn" aria-label="На главную, тренировка сохранится"><ChevronLeft size={26} aria-hidden /></Link>
          <h1 className="min-w-0 truncate font-bold">{d.name}</h1>
          <span className="num min-w-11 text-right text-2xl text-accent-ink">{percent}%</span>
        </div>
        <div role="progressbar" aria-label="Выполнено подходов" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-2 overflow-hidden rounded-full bg-raised">
          <div className="h-full origin-left rounded-full bg-accent transition-transform duration-300" style={{ transform: `scaleX(${percent / 100})` }} />
        </div>
      </header>

      {d.timer ? <RestTimer timer={d.timer} onChange={(timer) => set({ timer })} onClose={() => set({ timer: null })} />
        : <ExercisePhoto key={item.exerciseId} photo={item.photo ?? undefined} motion={item.photo2 ?? undefined} name={item.name} className="aspect-[16/9] w-full rounded-3xl" />}

      <section className="mt-5">
        <h2 className="h1">{item.name}</h2>
        <p className="mt-1 text-muted">{item.skipped ? "Пропущено" : finished(item) ? "Все подходы записаны" : `Подход ${item.done.length + 1} из ${item.sets}`}</p>
        <p className="num mt-4 text-7xl">
          {item.kind !== "time" && planWeight ? <>{fmt(planWeight, 2)}<span className="text-3xl text-muted"> кг × </span></> : null}{repsLabel(item)}
        </p>
        <p className="mt-2 text-muted">{item.kind === "time" ? "Держитесь, сколько сможете" : `Запас: RIR ${item.rir || "2"}`}</p>
        {item.equipment.startsWith("Штанга") && planWeight ? <div className="mt-3"><Barbell kg={planWeight} /></div> : null}
        <p className="mt-3">{item.last ? <><span className="text-muted">Прошлый раз, {fmtShort(item.last.date)}: </span><b>{item.last.sets.map((s) => setText(s, item.kind)).join(", ")}</b></> : <span className="text-muted">Первый раз: подберите вес, чтобы осталось 2–3 повтора в запасе.</span>}</p>
        {item.last?.note && <p className="mt-1 break-words text-muted">Комментарий в тот раз: {item.last.note}</p>}
        {item.note && <p className="mt-3 flex gap-2 rounded-2xl bg-surface px-4 py-3"><MessageSquare size={18} className="mt-1 flex-none text-muted" aria-hidden /><span className="min-w-0 break-words"><span className="sr-only">Комментарий: </span>{item.note}</span></p>}

        {item.done.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Записанные подходы">
            {item.done.map((s, n) => (
              <li key={n}><button type="button" className="btn btn-sm" onClick={() => setSheet({ edit: n })} aria-label={`Исправить подход ${n + 1}: ${setText(s, item.kind)}`}>
                <Check size={16} className="text-up" aria-hidden /><span className="num text-2xl">{setText(s, item.kind)}</span>{s.rir && <span className="text-sm text-muted">RIR {s.rir}</span>}
              </button></li>
            ))}
          </ul>
        )}

        <div className="sticky bottom-3 z-10 mt-5">
          {d.items.every(finished) && doneSets > 0
            ? <button type="button" className="btn btn-main !min-h-16 w-full text-xl" disabled={busy} onClick={finish}>{busy ? "Сохраняем" : "Завершить тренировку"}</button>
            : item.skipped ? <button type="button" className="btn btn-main !min-h-16 w-full text-xl" onClick={() => patchItem({ skipped: false })}>Вернуть упражнение</button>
            : finished(item) ? <button type="button" className="btn btn-main !min-h-16 w-full text-xl" onClick={() => set({ current: nextOpen(d.items) })}>К следующему упражнению</button>
            : <button type="button" className="btn btn-main !min-h-16 w-full text-xl" onClick={() => setSheet("set")}>Заполнить подход</button>}
        </div>
        {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
        <div className="mt-3 grid grid-cols-[1fr_1fr_3.25rem_3.25rem] gap-2">
          <button type="button" className="btn !px-2" disabled={finished(item)} onClick={() => { const items = d.items.map((i, n) => (n === d.current ? { ...i, skipped: true } : i)); set({ items, current: nextOpen(items) }); }}>Пропустить</button>
          <button type="button" className="btn !px-2" onClick={() => setSheet("replace")}>Заменить</button>
          <button type="button" className="btn !px-0" aria-label="Таймер отдыха" title="Таймер отдыха" disabled={!!d.timer} onClick={() => { unlockSound(); set({ timer: startTimer(item.restSec) }); scrollTo({ top: 0 }); }}><TimerIcon size={22} aria-hidden /></button>
          <button type="button" className="btn !px-0" aria-label={item.note ? "Изменить комментарий" : "Комментарий к упражнению"} title="Комментарий" onClick={() => setSheet("note")}><MessageSquare size={22} aria-hidden /></button>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="h2 mb-2">Вся тренировка</h2>
        <ol className="space-y-1">
          {d.items.map((i, n) => (
            <li key={i.key}>
              <button type="button" aria-current={n === d.current || undefined} onClick={() => { set({ current: n }); scrollTo({ top: 0 }); }}
                className={`flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl px-4 py-2 text-left ${n === d.current ? "bg-surface font-bold" : ""} ${i.skipped ? "text-muted line-through" : ""}`}>
                <span className="min-w-0 flex-1">{i.name}{i.note && <MessageSquare size={15} className="ml-2 inline text-muted" aria-label="есть комментарий" />}</span><span className={`num flex-none text-xl ${finished(i) && !i.skipped ? "text-up" : "text-muted"}`}>{i.done.length}/{total(i)}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="btn mt-3 w-full" onClick={() => setSheet("add")}>Добавить упражнение</button>
        {percent < 100 && <button type="button" className="btn mt-2 w-full" disabled={!doneSets || busy} onClick={() => setSheet("finish")}>Завершить раньше</button>}
        <button type="button" className="btn btn-danger mt-2 w-full !bg-transparent" onClick={() => setSheet("cancel")}>Отменить тренировку</button>
      </section>

      {sheet === "set" && <SetSheet title={`Подход ${item.done.length + 1}`} kind={item.kind} step={item.step} perHand={item.equipment === "Гантели"} initial={initialSet()}
        hint={`${item.name}. План: ${repsLabel(item)}${item.kind === "time" ? "" : ` повторов, RIR ${item.rir || "2"}`}`} onSave={record} onClose={() => setSheet(null)} />}
      {typeof sheet === "object" && sheet && <SetSheet title={`Исправить подход ${sheet.edit + 1}`} kind={item.kind} step={item.step} perHand={item.equipment === "Гантели"} initial={item.done[sheet.edit]}
        onSave={(s) => { patchItem({ done: item.done.map((x, n) => (n === sheet.edit ? s : x)) }); setSheet(null); }}
        onDelete={() => { patchItem({ done: item.done.filter((_, n) => n !== sheet.edit) }); setSheet(null); }} onClose={() => setSheet(null)} />}
      {(sheet === "replace" || sheet === "add") && (
        <ExercisePicker title={sheet === "replace" ? "Чем заменить" : "Добавить упражнение"} onClose={() => setSheet(null)}
          items={exercises.filter((e) => !d.items.some((i) => i.exerciseId === e.id))} onPick={pick} initialMuscle={sheet === "replace" ? item.muscle : undefined} />
      )}
      {sheet === "note" && <NoteSheet name={item.name} initial={item.note ?? ""} onClose={() => setSheet(null)} onSave={(note) => { patchItem({ note }); setSheet(null); }} />}
      {sheet === "finish" && (
        <Sheet title="Завершить раньше?" onClose={() => setSheet(null)}>
          <p className="mb-5 text-muted">Сохраним {count(doneSets, "подход", "подхода", "подходов")} из {allSets}. Остальное не засчитается.</p>
          {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
          <button type="button" className="btn btn-main w-full" disabled={busy} onClick={finish}>{busy ? "Сохраняем" : "Сохранить и завершить"}</button>
        </Sheet>
      )}
      {sheet === "cancel" && <Confirm title="Отменить тренировку?" text={doneSets ? `Записанные подходы (${doneSets}) удалятся и не попадут в статистику.` : "Ничего не записано, план останется на месте."} yes="Отменить её" onClose={() => setSheet(null)} onYes={() => { setSheet(null); writeDraft(userId, null); }} />}
    </div>
  );
}

function Nothing({ plan, hasDraft }: { plan: DayPlan; hasDraft?: boolean }) {
  const frozen = plan.kind === "frozen";
  return (
    <div className="pt-8">
      <h1 className="h1">{frozen ? "Программа на паузе" : "Сегодня отдых"}</h1>
      <p className="my-5 text-muted">{frozen ? "Вы отметили, что приболели. Отметьте, когда станет лучше, и программа продолжится мягко." + (hasDraft ? " Начатая тренировка сохранена." : "") : "По программе тренировки нет. Можно выбрать любой день программы вручную."}</p>
      {frozen ? <Link href="/wellbeing" className="btn btn-main w-full">Самочувствие</Link> : <Link href="/program" className="btn btn-main w-full">Выбрать день</Link>}
      <Link href="/" className="btn mt-3 w-full">На главную</Link>
    </div>
  );
}

function Done({ name, duration, volume, setCount, prev }: Summary & { duration: number; name: string }) {
  const diff = prev && prev.volume ? Math.round(((volume - prev.volume) / prev.volume) * 100) : null;
  return (
    <div className="pt-6">
      <h1 className="h1 !text-6xl">Готово</h1>
      <p className="mt-2 text-muted">{name}</p>
      <p className="num mt-10 text-8xl text-accent-ink">{fmt(volume, 0)}<span className="text-4xl text-muted"> кг</span></p>
      <p className="mt-1 text-muted">Общий тоннаж</p>
      <dl className="my-8 grid grid-cols-2 gap-4">
        <div><dt className="text-muted">Время</dt><dd className="num mt-2 text-4xl">{fmtDuration(duration)}</dd></div>
        <div><dt className="text-muted">Подходы</dt><dd className="num mt-2 text-4xl">{setCount}</dd></div>
      </dl>
      <p className="card">{!prev ? "Это первая такая тренировка. В следующий раз покажем сравнение." : <>В прошлый раз, {fmtDate(prev.date)}: {count(prev.setCount, "подход", "подхода", "подходов")}, {fmt(prev.volume, 0)} кг.{diff !== null && <b> {diff === 0 ? "Тоннаж тот же." : `Тоннаж ${diff > 0 ? "больше" : "меньше"} на ${Math.abs(diff)}%.`}</b>}</>}</p>
      <Link href="/progress" className="btn btn-main mt-6 !min-h-16 w-full text-lg">Посмотреть прогресс</Link>
      <Link href="/" className="btn mt-3 w-full">На главную</Link>
    </div>
  );
}
