"use client";
import { useState } from "react";
import { LIMITS } from "@/lib/limits";
import { Sheet } from "./sheet";

const QUICK = ["Вес перепутан", "Вес был занят", "Тренажёр был занят", "Странные ощущения", "Было тяжело", "Было легко"];

export function NoteSheet({ name, initial, onSave, onClose }: { name: string; initial: string; onSave: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(initial);
  const add = (q: string) => setText((t) => (t.includes(q) ? t : [t.trim(), q].filter(Boolean).join(". ").slice(0, LIMITS.note)));
  return (
    <Sheet title="Комментарий" onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave(text.trim()); }}>
        <p className="text-muted">{name}</p>
        <div className="flex flex-wrap gap-2">{QUICK.map((q) => <button key={q} type="button" className="chip !bg-raised" onClick={() => add(q)}>{q}</button>)}</div>
        <div>
          <label className="label" htmlFor="note">Что случилось</label>
          <textarea id="note" className="input min-h-28 py-3" value={text} maxLength={LIMITS.note} onChange={(e) => setText(e.target.value)} />
          <p className="mt-1 text-right text-sm text-muted">{text.length} из {LIMITS.note}</p>
        </div>
        <button className="btn btn-main w-full !min-h-14 text-lg">Сохранить комментарий</button>
        {initial && <button type="button" className="btn btn-danger w-full !bg-transparent" onClick={() => onSave("")}>Удалить комментарий</button>}
      </form>
    </Sheet>
  );
}
