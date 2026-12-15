"use client";
import { Minus, Plus } from "lucide-react";
import { useId } from "react";
import { parseNum } from "@/lib/format";
import { cleanNum } from "@/lib/limits";

export const toText = (n: number | null | undefined) => (n == null ? "" : String(Math.round(n * 100) / 100).replace(".", ","));

/** Число с крупными кнопками − и +. Значение хранится строкой, чтобы «32,5» можно было спокойно допечатать. */
export function Stepper({ label, value, onChange, step = 1, min = 0, max, big, decimal, placeholder, what = "Впишите допустимое число", unit = "" }: {
  label: string; value: string; onChange: (v: string) => void; step?: number; min?: number; max: number; big?: boolean; decimal?: boolean; placeholder?: string;
  /** Для подсказки: «Впишите допустимый вес: от 0 до 300 кг» */
  what?: string; unit?: string;
}) {
  const id = useId();
  const n = parseNum(value);
  const bad = n !== null && (n < min || n > max);
  const bump = (d: number) => onChange(toText(Math.min(max, Math.max(min, (n ?? 0) + d))));
  const btn = `grid flex-none place-items-center rounded-2xl bg-raised active:scale-95 disabled:opacity-40 ${big ? "size-16" : "size-12"}`;
  return (
    <div>
      <span className="label" aria-hidden>{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" className={btn} onClick={() => bump(-step)} disabled={n !== null && n <= min} aria-label={`${label}: меньше`}><Minus size={big ? 28 : 20} aria-hidden /></button>
        <input className={`num min-w-0 flex-1 rounded-2xl bg-transparent text-center ${big ? "h-16 text-6xl" : "h-12 text-3xl"} ${bad ? "text-danger" : ""}`} size={1}
          inputMode={decimal ? "decimal" : "numeric"} autoComplete="off" aria-label={label} aria-invalid={bad || undefined} aria-describedby={bad ? id : undefined} placeholder={placeholder} value={value}
          onFocus={(e) => e.target.select()} onChange={(e) => onChange(cleanNum(e.target.value, max, decimal))} />
        <button type="button" className={btn} onClick={() => bump(step)} disabled={n !== null && n >= max} aria-label={`${label}: больше`}><Plus size={big ? 28 : 20} aria-hidden /></button>
      </div>
      {bad && <p id={id} role="alert" className="mt-1.5 text-sm text-danger">{what}: от {min} до {max}{unit}</p>}
    </div>
  );
}
