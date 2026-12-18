"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ExerciseLite } from "@/lib/exercises";
import { GROUPS, groupOf, MUSCLES, SHOULDERS } from "@/lib/muscles";
import { ChipRow } from "./chip-row";
import { ExercisePhoto } from "./exercise-photo";

const PAGE = 40;

/** Обычный просмотр ведёт на карточку. С onPick это режим выбора или замены упражнения. */
export function ExerciseBrowser({ items, onPick, initialMuscle }: {
  items: ExerciseLite[]; onPick?: (e: ExerciseLite) => void; initialMuscle?: string;
}) {
  const [group, setGroup] = useState(initialMuscle ? groupOf(initialMuscle) : "");
  const [delt, setDelt] = useState(initialMuscle && SHOULDERS.includes(initialMuscle) ? initialMuscle : "");
  const [q, setQ] = useState("");
  const [equip, setEquip] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const equipments = [...items.reduce((m, e) => m.set(e.equipment, (m.get(e.equipment) ?? 0) + 1), new Map<string, number>())]
    .filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).map(([k]) => [k, k] as const);
  // Поиск не длиннее самого длинного названия плюс 5 символов
  const maxQuery = Math.max(0, ...items.map((e) => e.name.length)) + 5;
  const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е");
  const found = items.filter((e) =>
    (!group || groupOf(e.muscle) === group) && (group !== "shoulders" || !delt || e.muscle === delt) && (!equip || e.equipment === equip) &&
    norm(`${e.name} ${e.primary} ${e.equipment}`).includes(norm(q.trim())));

  const card = (e: ExerciseLite) => (
    <>
      <ExercisePhoto photo={e.photos[0]} name={e.name} className="aspect-[4/3] w-28 flex-none rounded-2xl" />
      <span className="min-w-0 py-1">
        <span className="block font-bold leading-snug">{e.name}</span>
        <span className="mt-1 block text-sm text-muted">{MUSCLES[e.muscle]}</span>
        <span className="block text-sm text-muted">{e.equipment}</span>
      </span>
    </>
  );
  const cardClass = `flex w-full items-center gap-4 rounded-3xl ${onPick ? "bg-raised" : "bg-surface"} p-2.5 pr-4 text-left`;

  return (
    <div className={onPick ? "flex min-h-0 flex-1 flex-col" : ""}>
      <div className="relative flex-none">
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input className="input !pl-12" type="search" placeholder="Название, мышца или оборудование" aria-label="Поиск упражнения" value={q} maxLength={maxQuery} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} />
      </div>
      <div className="mt-3 flex-none"><ChipRow label="Группа мышц" value={group} onChange={(id) => { setGroup(id); setDelt(""); setLimit(PAGE); }} options={[["", "Все"], ...GROUPS.filter(([id]) => items.some((e) => groupOf(e.muscle) === id))]} /></div>
      {group === "shoulders" && (
        <div className="mt-1 flex-none"><ChipRow label="Пучок дельты" value={delt} onChange={(id) => { setDelt(id); setLimit(PAGE); }} options={[["", "Все плечи"], ...SHOULDERS.map((id) => [id, MUSCLES[id].split(" ")[0]] as const)]} /></div>
      )}
      <div className="mt-1 flex-none"><ChipRow label="Оборудование" value={equip} onChange={(id) => { setEquip(id); setLimit(PAGE); }} options={[["", "Любое"], ...equipments]} /></div>
      <div key={`${group}|${delt}|${equip}`} className={`mt-4 ${onPick ? "sheet-list" : ""}`}>
      {found.length ? (
        <ul className="space-y-3">
          {found.slice(0, limit).map((e) => (
            <li key={e.id}>
              {onPick ? <button type="button" className={cardClass} onClick={() => onPick(e)}>{card(e)}</button>
                : <Link href={`/exercises/${e.id}`} className={cardClass}>{card(e)}</Link>}
            </li>
          ))}
        </ul>
      ) : null}
      {found.length > limit && (
        <button type="button" className="btn mt-3 w-full" onClick={() => setLimit((n) => n + PAGE)}>Показать ещё · осталось {found.length - limit}</button>
      )}
      {found.length ? null : (
        <div className="card !bg-raised">
          <p>Ничего не нашлось. Попробуйте другое слово или сбросьте фильтр.</p>
          <button type="button" className="btn btn-sm mt-4 !bg-surface" onClick={() => { setQ(""); setGroup(""); setEquip(""); }}>Сбросить</button>
        </div>
      )}
      </div>
    </div>
  );
}
