"use client";
import { Plus, Search, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { addFood, createFood, deleteFood, removeFoodLog } from "@/actions/food";
import type { foodLogs, foods } from "@/db/schema";
import { fmt, parseNum } from "@/lib/format";
import { cleanNum, LIMITS } from "@/lib/limits";
import { MEALS, type Meal } from "@/lib/nutrition";
import { ActionButton } from "./action-button";
import { ChipRow } from "./chip-row";
import { Sheet } from "./sheet";
import { Stepper, toText } from "./stepper";

type Food = typeof foods.$inferSelect;
type Log = typeof foodLogs.$inferSelect;

export function FoodDiary({ date, foods: list, logs }: { date: string; foods: Food[]; logs: Log[] }) {
  const [meal, setMeal] = useState<Meal | null>(null);
  return (
    <section className="space-y-3">
      <h2 className="h2">Дневник еды</h2>
      {(Object.keys(MEALS) as Meal[]).map((m) => {
        const rows = logs.filter((l) => l.meal === m);
        return (
          <div key={m} className="card !py-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold">{MEALS[m]}</h3>
              <div className="flex items-center gap-2">
                {rows.length > 0 && <span className="text-sm text-muted">{fmt(rows.reduce((a, r) => a + r.kcal, 0), 0)} ккал</span>}
                <button type="button" className="icon-btn bg-raised !text-text" aria-label={`Добавить: ${MEALS[m].toLowerCase()}`} onClick={() => setMeal(m)}><Plus size={22} aria-hidden /></button>
              </div>
            </div>
            {rows.length > 0 && (
              <ul className="mt-2 divide-y divide-line">
                {rows.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 py-1.5">
                    <span className="min-w-0 flex-1"><span className="block">{r.name}</span><span className="text-sm text-muted">{fmt(r.grams)} г, {fmt(r.kcal, 0)} ккал</span></span>
                    <ActionButton className="icon-btn" label={`Удалить ${r.name}`} action={removeFoodLog.bind(null, r.id)}><Trash2 size={18} aria-hidden /></ActionButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {meal && <AddFood key={meal} date={date} meal={meal} list={list} onClose={() => setMeal(null)} />}
    </section>
  );
}

function AddFood({ date, meal, list, onClose }: { date: string; meal: Meal; list: Food[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [pickId, setPickId] = useState<number | null>(null);
  const [own, setOwn] = useState(false);
  const [grams, setGrams] = useState("100");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е");
  const words = norm(q).split(/\s+/).filter(Boolean);
  const cats = [...new Set(list.map((f) => f.category))].sort((a, b) => Number(b === "Мои продукты") - Number(a === "Мои продукты") || a.localeCompare(b, "ru"));
  const found = list.filter((f) => (!cat || f.category === cat) && words.every((w) => norm(f.name).includes(w)));
  const food = list.find((f) => f.id === pickId);
  const k = (parseNum(grams) ?? 0) / 100;

  const save = () => start(async () => {
    try {
      const res = await addFood({ date, meal, foodId: food!.id, grams });
      if (res.error) setError(res.error); else onClose();
    } catch { setError("Нет связи с сервером. Попробуйте ещё раз."); }
  });

  if (own) return <OwnFood onClose={() => setOwn(false)} onDone={(id) => { setOwn(false); setGrams("100"); setPickId(id); }} initialName={q} />;
  if (food) return (
    <Sheet key="grams" title={food.name} onClose={() => setPickId(null)}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Stepper big label="Граммы" value={grams} onChange={setGrams} step={10} min={1} max={5000} decimal what="Впишите допустимый вес порции" unit=" г" />
        {food.measures.length > 0 && (
          <div>
            <span className="label">Порция в удобных мерах</span>
            <div className="flex flex-wrap gap-2">
              {food.measures.map((m) => [1, 2, 3].map((n) => <button key={m.label + n} type="button" className="chip !bg-raised" onClick={() => setGrams(toText(m.grams * n))}>{n} × {m.label}</button>))}
            </div>
            <p className="mt-2 text-sm text-muted">{food.measures.map((m) => `${m.label}: ${fmt(m.grams)} г`).join("; ")}</p>
          </div>
        )}
        <p><span className="num text-5xl">{fmt(food.kcal * k, 0)}</span> ккал <span className="block pt-1 text-sm text-muted">Белки {fmt(food.protein * k)} г, жиры {fmt(food.fat * k)} г, углеводы {fmt(food.carbs * k)} г</span></p>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button className="btn btn-main w-full !min-h-14 text-lg" disabled={busy}>{busy ? "Добавляем" : `Добавить в ${{ breakfast: "завтрак", lunch: "обед", dinner: "ужин", snack: "перекус" }[meal]}`}</button>
        {food.userId !== null && <ActionButton className="btn btn-danger w-full !bg-transparent" action={async () => { await deleteFood(food.id); setPickId(null); }} confirm={{ title: "Удалить продукт?", text: "Он пропадёт из поиска. Записи в дневнике останутся.", yes: "Удалить" }}>Удалить мой продукт</ActionButton>}
      </form>
    </Sheet>
  );
  return (
    <Sheet key="list" title={MEALS[meal]} onClose={onClose} tall>
      <div className="relative flex-none">
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input className="input !pl-12" type="search" placeholder="Например, гречка варёная" aria-label="Поиск продукта" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="mt-3 flex-none"><ChipRow label="Категория" value={cat} onChange={setCat} options={[["", "Все"], ...cats.map((c) => [c, c] as const)]} /></div>
      <div key={cat} className="sheet-list mt-2">
      <ul className=" divide-y divide-line">
        {found.map((f) => (
          <li key={f.id}>
            <button type="button" className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left" onClick={() => { setPickId(f.id); setError(""); setGrams(toText(f.measures[0]?.grams ?? 100)); }}>
              <span>{f.name}</span><span className="flex-none text-sm text-muted">{fmt(f.kcal, 0)} ккал / 100 г</span>
            </button>
          </li>
        ))}
      </ul>
      {!found.length && <p className="py-4 text-muted">Такого продукта нет. Добавьте свой: данные есть на упаковке.</p>}
      <button type="button" className="btn mt-3 w-full" onClick={() => setOwn(true)}>Добавить свой продукт</button>
      </div>
    </Sheet>
  );
}

function OwnFood({ onClose, onDone, initialName }: { onClose: () => void; onDone: (id: number) => void; initialName: string }) {
  const [v, setV] = useState({ name: initialName.slice(0, LIMITS.name), kcal: "", protein: "", fat: "", carbs: "" });
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const save = () => start(async () => {
    try { const r = await createFood(v); if (r.id) onDone(r.id); else setError(r.error ?? "Не удалось сохранить"); } catch { setError("Нет связи с сервером. Попробуйте ещё раз."); }
  });
  return (
    <Sheet key="own" title="Свой продукт" onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div><label className="label" htmlFor="fname">Название</label><input id="fname" className="input" maxLength={LIMITS.name} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
        <p className="text-sm text-muted">На 100 граммов</p>
        <div className="grid grid-cols-2 gap-3">
          {([["kcal", "Калории, ккал"], ["protein", "Белки, г"], ["fat", "Жиры, г"], ["carbs", "Углеводы, г"]] as const).map(([key, label]) => (
            <div key={key}><label className="label" htmlFor={`f-${key}`}>{label}</label><input id={`f-${key}`} className="input num !text-2xl" inputMode="decimal" value={v[key]} onChange={(e) => setV({ ...v, [key]: cleanNum(e.target.value, 900, true) })} /></div>
          ))}
        </div>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button className="btn btn-main w-full" disabled={busy}>{busy ? "Сохраняем" : "Сохранить продукт"}</button>
      </form>
    </Sheet>
  );
}
