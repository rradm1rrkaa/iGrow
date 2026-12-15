import { fmt } from "@/lib/format";

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const H: Record<number, number> = { 25: 60, 20: 60, 15: 50, 10: 42, 5: 32, 2.5: 25, 1.25: 20 };
/** Подсказка, сколько блинов повесить на гриф 20 кг с каждой стороны. */
export function Barbell({ kg }: { kg: number }) {
  let side = (kg - 20) / 2;
  if (side < 0) return null;
  const plates: number[] = [];
  for (const p of PLATES) while (side >= p - 1e-6) { plates.push(p); side -= p; }
  if (side > 0.01 || plates.length > 7) return null;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 150 64" className="h-12 w-28 flex-none" aria-hidden>
        <rect x="0" y="30" width="150" height="4" rx="2" fill="var(--muted)" /><rect x="26" y="25" width="5" height="14" rx="1.5" fill="var(--muted)" />
        {plates.map((p, i) => <rect key={i} x={34 + i * 14} y={32 - H[p] / 2} width="11" height={H[p]} rx="3" fill="var(--accent)" stroke="var(--on-accent)" strokeWidth=".5" />)}
      </svg>
      <p className="text-sm text-muted">{plates.length ? <>На каждую сторону: <b className="text-text">{plates.map((p) => fmt(p, 2)).join(" + ")}</b></> : "Пустой гриф"}<br />Гриф 20 кг</p>
    </div>
  );
}
