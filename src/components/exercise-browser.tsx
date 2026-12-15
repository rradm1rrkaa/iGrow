"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ExerciseLite } from "@/lib/exercises";
import { GROUPS, groupOf, MUSCLES, SHOULDERS } from "@/lib/muscles";
import { ExercisePhoto } from "./exercise-photo";

/** Обычный просмотр ведёт на карточку. С onPick это режим выбора или замены упражнения. */
export function ExerciseBrowser({ items, onPick, initialMuscle }: {
  items: ExerciseLite[]; onPick?: (e: ExerciseLite) => void; initialMuscle?: string;
}) {
  const [group, setGroup] = useState(initialMuscle ? groupOf(initialMuscle) : "");
  const [delt, setDelt] = useState(initialMuscle && SHOULDERS.includes(initialMuscle) ? initialMuscle : "");
  const [q, setQ] = useState("");
  const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е");
  const found = items.filter((e) =>
    (!group || groupOf(e.muscle) === group) && (group !== "shoulders" || !delt || e.muscle === delt) &&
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
  const cardClass = "flex w-full items-center gap-4 rounded-3xl bg-surface p-2.5 pr-4 text-left";

  return (
    <div>
      <div className="relative">
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input className="input !pl-12" type="search" placeholder="Название, мышца или оборудование" aria-label="Поиск упражнения" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="no-bar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="Группа мышц">
        <button type="button" className="chip" aria-pressed={!group} onClick={() => setGroup("")}>Все</button>
        {GROUPS.map(([id, label]) => (
          <button key={id} type="button" className="chip" aria-pressed={group === id} onClick={() => { setGroup(id); setDelt(""); }}>{label}</button>
        ))}
      </div>
      {group === "shoulders" && (
        <div className="no-bar -mx-4 mt-1 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="Пучок дельты">
          <button type="button" className="chip" aria-pressed={!delt} onClick={() => setDelt("")}>Все плечи</button>
          {SHOULDERS.map((id) => <button key={id} type="button" className="chip" aria-pressed={delt === id} onClick={() => setDelt(id)}>{MUSCLES[id].split(" ")[0]}</button>)}
        </div>
      )}
      {found.length ? (
        <ul className="mt-4 space-y-3">
          {found.map((e) => (
            <li key={e.id}>
              {onPick ? <button type="button" className={cardClass} onClick={() => onPick(e)}>{card(e)}</button>
                : <Link href={`/exercises/${e.id}`} className={cardClass}>{card(e)}</Link>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="card mt-4">
          <p>Ничего не нашлось. Попробуйте другое слово или сбросьте фильтр.</p>
          <button type="button" className="btn btn-sm mt-4" onClick={() => { setQ(""); setGroup(""); }}>Сбросить</button>
        </div>
      )}
    </div>
  );
}
