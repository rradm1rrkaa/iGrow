"use client";
import { Minus, Plus } from "lucide-react";
import { parseNum } from "@/lib/format";

export const toText = (n: number | null | undefined) => (n == null ? "" : String(Math.round(n * 100) / 100).replace(".", ","));

/** Число с крупными кнопками − и +. Значение хранится строкой, чтобы «32,5» можно было спокойно допечатать. */
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 999, big, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; step?: number; min?: number; max?: number; big?: boolean; placeholder?: string;
}) {
  const n = parseNum(value);
  const bump = (d: number) => onChange(toText(Math.min(max, Math.max(min, (n ?? 0) + d))));
  const btn = `grid flex-none place-items-center rounded-2xl bg-raised active:scale-95 disabled:opacity-40 ${big ? "size-16" : "size-12"}`;
  return (
    <div>
      <span className="label" aria-hidden>{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" className={btn} onClick={() => bump(-step)} disabled={n !== null && n <= min} aria-label={`${label}: меньше`}><Minus size={big ? 28 : 20} aria-hidden /></button>
        <input className={`num min-w-0 flex-1 rounded-2xl bg-transparent text-center ${big ? "h-16 text-6xl" : "h-12 text-3xl"}`} size={1}
          inputMode="decimal" autoComplete="off" aria-label={label} placeholder={placeholder} value={value}
          onFocus={(e) => e.target.select()} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))} />
        <button type="button" className={btn} onClick={() => bump(step)} disabled={n !== null && n >= max} aria-label={`${label}: больше`}><Plus size={big ? 28 : 20} aria-hidden /></button>
      </div>
    </div>
  );
}
