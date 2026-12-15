"use client";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, GripVertical, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { deleteProgram, saveProgram } from "@/actions/programs";
import { WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/dates";
import type { ExerciseLite } from "@/lib/exercises";
import { fmt, parseNum } from "@/lib/format";
import { cleanRir, LIMITS } from "@/lib/limits";
import type { Program } from "@/lib/plan";
import { ActionButton } from "./action-button";
import { Collapse } from "./collapse";
import { ExercisePicker } from "./exercise-picker";
import { Sheet } from "./sheet";
import { Stepper, toText } from "./stepper";

type Item = { key: string; exerciseId: string; sets: string; repsMin: string; repsMax: string; weight: string; rir: string; rest: string };
type Day = { weekday: number; name: string; items: Item[] };
let seq = 0;
const key = () => `n${++seq}`;

export function ProgramEditor({ program, exercises }: { program: Program; exercises: ExerciseLite[] }) {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const [name, setName] = useState(program.name.slice(0, LIMITS.name));
  const [days, setDays] = useState<Day[]>(() => program.days.map((d, di) => ({
    weekday: d.weekday, name: d.name.slice(0, LIMITS.name),
    items: d.items.map((i, ii) => ({ key: `${di}-${ii}`, exerciseId: i.exerciseId, sets: toText(i.sets), repsMin: toText(i.repsMin), repsMax: toText(i.repsMax), weight: toText(i.weight), rir: i.rir, rest: toText(i.restSec) })),
  })));
  const [current, setCurrent] = useState(program.days[0]?.weekday ?? 1);
  const [open, setOpen] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ replace?: string; muscle?: string } | null>(null);
  const [moving, setMoving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [busy, start] = useTransition();
  const router = useRouter();
  const dndId = useId();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const day = days.find((d) => d.weekday === current);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change(fn: (d: Day[]) => Day[]) { setDays(fn); setDirty(true); setMessage({}); }
  const editDay = (fn: (d: Day) => Day) => change((all) => all.map((d) => (d.weekday === current ? fn(d) : d)));
  const editItem = (k: string, patch: Partial<Item>) => editDay((d) => ({ ...d, items: d.items.map((i) => (i.key === k ? { ...i, ...patch } : i)) }));

  function pick(e: ExerciseLite) {
    if (picker?.replace) {
      const old = byId.get(day?.items.find((i) => i.key === picker.replace)?.exerciseId ?? "");
      // Секунды виса не должны стать повторами, и наоборот
      const reset = (old?.kind === "time") === (e.kind === "time") ? {} : e.kind === "time" ? { repsMin: "30", repsMax: "60" } : { repsMin: "8", repsMax: "12" };
      editItem(picker.replace, { exerciseId: e.id, weight: "", ...reset });
    }
    else {
      const timed = e.kind === "time";
      const item: Item = { key: key(), exerciseId: e.id, sets: "3", repsMin: timed ? "30" : "8", repsMax: timed ? "60" : "12", weight: "", rir: "2", rest: "120" };
      editDay((d) => ({ ...d, items: [...d.items, item] }));
      setOpen(item.key);
    }
    setPicker(null);
  }
  function drop({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    editDay((d) => ({ ...d, items: arrayMove(d.items, d.items.findIndex((i) => i.key === active.id), d.items.findIndex((i) => i.key === over.id)) }));
  }
  function moveDay(to: number) {
    change((all) => all.map((d) => (d.weekday === current ? { ...d, weekday: to } : d.weekday === to ? { ...d, weekday: current } : d)).sort((a, b) => a.weekday - b.weekday));
    setCurrent(to);
  }
  const save = () => start(async () => {
    const num = (s: string) => parseNum(s) ?? -1;
    for (const d of days) for (const i of d.items) {
      const ex = byId.get(i.exerciseId)!, max = ex.kind === "time" ? LIMITS.seconds : LIMITS.planReps;
      const out = (s: string, min: number, top: number) => num(s) < min || num(s) > top;
      const wrong = out(i.sets, 1, LIMITS.sets) ? `подходы от 1 до ${LIMITS.sets}`
        : out(i.repsMin, 1, max) || out(i.repsMax, 1, max) ? `${ex.kind === "time" ? "секунды" : "повторы"} от 1 до ${max}`
        : num(i.repsMin) > num(i.repsMax) ? "«от» не больше, чем «до»"
        : i.weight.trim() && out(i.weight, 0, LIMITS.weight) ? `допустимый вес до ${LIMITS.weight} кг`
        : out(i.rest, 15, LIMITS.rest) ? `отдых от 15 до ${LIMITS.rest} секунд` : "";
      if (wrong) { setCurrent(d.weekday); setOpen(i.key); return setMessage({ error: `${ex.name}: ${wrong}` }); }
    }
    try {
      const res = await saveProgram(program.id, {
        name, days: days.map((d) => ({
          weekday: d.weekday, name: d.name,
          items: d.items.map((i) => ({ exerciseId: i.exerciseId, sets: num(i.sets), repsMin: num(i.repsMin), repsMax: num(i.repsMax), weight: i.weight.trim() ? num(i.weight) : null, rir: i.rir, restSec: num(i.rest) })),
        })),
      });
      if (res.error) return setMessage({ error: res.error });
      setDirty(false);
      setMessage({ ok: "Программа сохранена" });
      router.refresh();
    } catch { setMessage({ error: "Нет связи с сервером. Изменения на экране целы, попробуйте сохранить ещё раз." }); }
  });

  return (
    <div className="pb-24">
      <label className="label" htmlFor="pname">Название программы</label>
      <input id="pname" className="input mb-5 !text-lg font-bold" value={name} maxLength={LIMITS.name} onChange={(e) => { setName(e.target.value); setDirty(true); }} />

      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="День недели">
        {WEEKDAYS_SHORT.map((w, i) => {
          const has = days.some((d) => d.weekday === i + 1), on = current === i + 1;
          return (
            <button key={w} type="button" aria-pressed={on} aria-label={`${WEEKDAYS[i]}${has ? "" : ", отдых"}`} onClick={() => { setCurrent(i + 1); setOpen(null); }}
              className={`min-h-14 rounded-2xl text-sm font-bold ${on ? "bg-accent text-on-accent" : has ? "bg-raised" : "text-muted"}`}>{w}</button>
          );
        })}
      </div>

      {!day ? (
        <div key={current} className="card appear mt-5">
          <h2 className="h2">{WEEKDAYS[current - 1]}: отдых</h2>
          <p className="my-3 text-muted">Добавьте тренировку, если хотите заниматься в этот день.</p>
          <button type="button" className="btn btn-main w-full" onClick={() => change((all) => [...all, { weekday: current, name: "Тренировка", items: [] }].sort((a, b) => a.weekday - b.weekday))}>Добавить тренировку</button>
        </div>
      ) : (
        <section key={current} className="appear mt-5">
          <label className="label" htmlFor="dname">Название тренировки</label>
          <input id="dname" className="input font-bold" value={day.name} maxLength={LIMITS.name} onChange={(e) => editDay((d) => ({ ...d, name: e.target.value }))} />
          <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
            <SortableContext items={day.items.map((i) => i.key)} strategy={verticalListSortingStrategy}>
              <ul className="mt-4 space-y-2">
                {day.items.map((i) => {
                  const ex = byId.get(i.exerciseId)!;
                  return (
                    <Row key={i.key} item={i} ex={ex} open={open === i.key} onToggle={() => setOpen(open === i.key ? null : i.key)} onEdit={(p) => editItem(i.key, p)}
                      onReplace={() => setPicker({ replace: i.key, muscle: ex.muscle })} onRemove={() => editDay((d) => ({ ...d, items: d.items.filter((x) => x.key !== i.key) }))} />
                  );
                })}
              </ul>
            </SortableContext>
          </DndContext>
          {day.items.length === 0 && <p className="card mt-4 text-muted">В этом дне пока нет упражнений.</p>}
          <button type="button" className="btn mt-3 w-full" onClick={() => setPicker({})}><Plus size={20} aria-hidden />Добавить упражнение</button>
          <button type="button" className="btn mt-2 w-full" onClick={() => setMoving(true)}>Перенести на другой день</button>
          <button type="button" className="btn btn-danger mt-2 w-full !bg-transparent" onClick={() => change((all) => all.filter((d) => d.weekday !== current))}>Сделать днём отдыха</button>
        </section>
      )}

      <div className="mt-8 border-t border-line pt-5">
        <ActionButton className="btn btn-danger w-full" action={deleteProgram.bind(null, program.id)} confirm={{ title: "Удалить программу?", text: "Она удалится навсегда. История тренировок останется.", yes: "Удалить" }}>Удалить программу</ActionButton>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-10 bg-bg">
        <div className="mx-auto max-w-[560px] px-4 py-3">
          {message.error && <p role="alert" className="mb-2 text-danger">{message.error}</p>}
          <button type="button" className="btn btn-main w-full" disabled={busy || !dirty} onClick={save}>{busy ? "Сохраняем" : dirty ? "Сохранить программу" : message.ok ?? "Изменений нет"}</button>
        </div>
      </div>

      {picker && (
        <ExercisePicker title={picker.replace ? "Чем заменить" : "Выберите упражнение"} onClose={() => setPicker(null)}
          items={exercises.filter((e) => !day?.items.some((i) => i.exerciseId === e.id))} onPick={pick} initialMuscle={picker.muscle} />
      )}
      {moving && day && (
        <Sheet title="Перенести на другой день" onClose={() => setMoving(false)}>
          <p className="mb-4 text-muted">Если день занят, тренировки поменяются местами.</p>
          <ul className="space-y-2">
            {WEEKDAYS.map((w, i) => i + 1 !== current && (
              <li key={w}><button type="button" className="btn w-full !justify-between" onClick={() => { moveDay(i + 1); setMoving(false); }}>
                <span>{w}</span><span className="min-w-0 truncate font-normal text-muted">{days.find((d) => d.weekday === i + 1)?.name ?? "отдых"}</span>
              </button></li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}

function Row({ item, ex, open, onToggle, onEdit, onReplace, onRemove }: {
  item: Item; ex: ExerciseLite; open: boolean; onToggle: () => void; onEdit: (p: Partial<Item>) => void; onReplace: () => void; onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.key });
  const w = parseNum(item.weight);
  const timed = ex.kind === "time";
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={`rounded-3xl bg-surface p-2 ${isDragging ? "relative z-10 outline-2 outline-accent-ink" : ""}`}>
      <div className="flex items-center gap-1">
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} className="icon-btn touch-none cursor-grab" aria-label={`Переместить: ${ex.name}`}><GripVertical size={22} aria-hidden /></button>
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl pr-2 text-left">
          <span className="min-w-0 flex-1">
            <span className="block font-bold leading-snug">{ex.name}</span>
            <span className="text-sm text-muted">{item.sets}×{item.repsMin === item.repsMax ? item.repsMin : `${item.repsMin}–${item.repsMax}`}{timed && " с"}{w !== null && `, ${fmt(w, 2)} кг`}</span>
          </span>
          <ChevronDown size={20} aria-hidden className={`flex-none text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      <Collapse open={open}>
        <div className="space-y-4 p-3">
          <Stepper label="Подходы" value={item.sets} onChange={(v) => onEdit({ sets: v })} min={1} max={LIMITS.sets} what="Впишите допустимое число подходов" />
          <div className="grid gap-4 min-[420px]:grid-cols-2">
            <Stepper label={timed ? "Секунды, от" : "Повторы, от"} value={item.repsMin} onChange={(v) => onEdit({ repsMin: v })} min={1} max={timed ? LIMITS.seconds : LIMITS.planReps} what="Допустимо" step={timed ? 5 : 1} />
            <Stepper label={timed ? "Секунды, до" : "Повторы, до"} value={item.repsMax} onChange={(v) => onEdit({ repsMax: v })} min={1} max={timed ? LIMITS.seconds : LIMITS.planReps} what="Допустимо" step={timed ? 5 : 1} />
          </div>
          {!timed && <Stepper label={ex.equipment === "Гантели" ? "Вес одной гантели, кг" : ex.kind === "bodyweight" ? "Дополнительный вес, кг" : "Рабочий вес, кг"} value={item.weight} placeholder="–" onChange={(v) => onEdit({ weight: v })} step={ex.step} max={LIMITS.weight} decimal what="Впишите допустимый вес" unit=" кг" />}
          <Stepper label="Отдых, секунды" value={item.rest} onChange={(v) => onEdit({ rest: v })} step={15} min={15} max={LIMITS.rest} what="Впишите допустимый отдых" unit=" с" />
          <div>
            <label className="label" htmlFor={`rir-${item.key}`}>Целевой RIR: сколько повторов оставить в запасе</label>
            <input id={`rir-${item.key}`} className="input" value={item.rir} maxLength={8} placeholder="2 или 1–2" onChange={(e) => onEdit({ rir: cleanRir(e.target.value) })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn" onClick={onReplace}>Заменить</button>
            <button type="button" className="btn btn-danger" onClick={onRemove}>Убрать</button>
          </div>
        </div>
      </Collapse>
    </li>
  );
}
