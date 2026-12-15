"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDate, fmtShort } from "@/lib/dates";
import { fmt } from "@/lib/format";

export type ChartPoint = { date: string; value: number; note?: string; easy?: boolean };

/** Одна линия во времени. Серые точки: разгрузка и восстановление. */
export function TrendChart({ points, unit, label, byTime }: { points: ChartPoint[]; unit: string; label: string; byTime?: boolean }) {
  // Тренировки идут через равные шаги (две за день не накладываются), вес тела по календарю
  const data = points.map((p, i) => ({ ...p, t: byTime ? Date.parse(`${p.date}T00:00:00Z`) : i }));
  const dateAt = (t: number) => data.find((d) => d.t === t)?.date ?? points[0].date;
  const values = points.map((p) => p.value), lo = Math.min(...values), hi = Math.max(...values), pad = Math.max((hi - lo) * 0.15, hi * 0.02, 1);
  const days = [...new Set(data.map((d) => d.t))];
  const ticks = days.length <= 5 ? days : [0, 1, 2, 3].map((i) => days[Math.round((i * (days.length - 1)) / 3)]);
  return (
    <figure aria-label={`${label}: от ${fmt(values[0], 1)} до ${fmt(values.at(-1)!, 1)} ${unit}, записей ${points.length}`}>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 224 }}>
          <LineChart data={data} margin={{ top: 12, right: 14, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} ticks={ticks} tickFormatter={(t) => fmtShort(dateAt(t))} tick={{ fill: "var(--muted)", fontSize: 12 }} tickLine={false} axisLine={false} padding={{ left: 8, right: 8 }} />
            <YAxis domain={[Math.max(0, Math.floor(lo - pad)), Math.ceil(hi + pad)]} width={36} tickCount={4} allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ stroke: "var(--muted)" }} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as ChartPoint | undefined;
              if (!active || !p) return null;
              return <div className="rounded-xl bg-raised px-3 py-2 text-sm"><p className="num text-2xl">{fmt(p.value, 2)} {unit}</p><p className="text-muted">{fmtDate(p.date)}{p.note && `, ${p.note}`}</p></div>;
            }} />
            <Line dataKey="value" type="linear" stroke="var(--accent-ink)" strokeWidth={2.5} isAnimationActive={false} activeDot={{ r: 7, fill: "var(--accent-ink)", stroke: "var(--surface)", strokeWidth: 2 }}
              dot={({ cx, cy, index, payload }) => <circle key={index} cx={cx} cy={cy} r={5} fill={payload.easy ? "var(--muted)" : "var(--accent-ink)"} stroke="var(--surface)" strokeWidth={2} />} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
