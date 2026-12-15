"use client";
import { useState } from "react";
import { parseNum } from "@/lib/format";
import { cleanRir, LIMITS } from "@/lib/limits";
import type { SetRow } from "./draft";
import { Sheet } from "./sheet";
import { Stepper, toText } from "./stepper";

export function SetSheet({ title, kind, step, perHand, initial, hint, onSave, onDelete, onClose }: {
  title: string; kind: "weight" | "bodyweight" | "time"; step: number; perHand: boolean; initial: SetRow; hint?: string;
  onSave: (s: SetRow) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [weight, setWeight] = useState(toText(initial.weight));
  const [reps, setReps] = useState(toText(initial.reps));
  const [rir, setRir] = useState(initial.rir ?? "");
  const [error, setError] = useState("");
  const timed = kind === "time", maxReps = timed ? LIMITS.seconds : LIMITS.reps;
  function save() {
    const w = weight.trim() ? parseNum(weight) : null, r = parseNum(reps);
    if (weight.trim() && (w === null || w > LIMITS.weight)) return setError(`Впишите допустимый вес: от 0 до ${LIMITS.weight} кг`);
    if (kind === "weight" && w === null) return setError("Укажите вес");
    if (r === null || !Number.isInteger(r) || r < 1 || r > maxReps) return setError(timed ? `Время: от 1 до ${maxReps} секунд` : `Повторы: целое число от 1 до ${maxReps}`);
    onSave({ weight: w, reps: r, rir: rir.trim() || null });
  }
  return (
    <Sheet title={title} onClose={onClose}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
        {hint && <p className="text-muted">{hint}</p>}
        {!timed && <Stepper big label={kind === "bodyweight" ? "Дополнительный вес, кг" : perHand ? "Вес одной гантели, кг" : "Вес, кг"} value={weight} placeholder="–" onChange={setWeight} step={step} max={LIMITS.weight} decimal what="Впишите допустимый вес" unit=" кг" />}
        <Stepper big label={timed ? "Секунды" : "Повторы"} value={reps} onChange={setReps} step={timed ? 5 : 1} min={1} max={maxReps} what={timed ? "Впишите допустимое время" : "Впишите допустимое число повторов"} unit={timed ? " с" : ""} />
        <div>
          <label className="label" htmlFor="rir">RIR: сколько ещё смогли бы</label>
          <div className="flex gap-1.5">
            {["0", "1", "2", "3", "4+"].map((v) => (
              <button key={v} type="button" aria-pressed={rir === v} onClick={() => setRir(rir === v ? "" : v)} className={`num h-12 min-w-0 flex-1 rounded-2xl text-2xl ${rir === v ? "bg-accent text-on-accent" : "bg-raised"}`}>{v}</button>
            ))}
            <input id="rir" className="num h-12 w-16 rounded-2xl bg-raised text-center text-2xl" value={rir} maxLength={8} placeholder="1–2" onChange={(e) => setRir(cleanRir(e.target.value))} />
          </div>
        </div>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button className="btn btn-main w-full !min-h-16 text-lg">Записать</button>
        {onDelete && <button type="button" className="btn btn-danger w-full !bg-transparent" onClick={onDelete}>Удалить подход</button>}
      </form>
    </Sheet>
  );
}
