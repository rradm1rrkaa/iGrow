"use client";
import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteBodyWeight, saveBodyWeight } from "@/actions/profile";
import { fmtDate } from "@/lib/dates";
import { fmt } from "@/lib/format";
import { ActionButton } from "./action-button";
import { Stepper, toText } from "./stepper";
import { TrendChart } from "./trend-chart";

export function BodyWeight({ rows, today, current }: { rows: { id: string; date: string; kg: number }[]; today: string; current: number }) {
  const [kg, setKg] = useState(toText(current));
  const [date, setDate] = useState(today);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const save = () => start(async () => {
    try { setError((await saveBodyWeight(date, kg)).error ?? ""); } catch { setError("Нет связи с сервером. Попробуйте ещё раз."); }
  });
  return (
    <section>
      <h2 className="h2 mb-3">Вес тела</h2>
      <div className="card">
        {rows.length > 1 && <TrendChart points={rows.map((r) => ({ date: r.date, value: r.kg }))} unit="кг" label="Вес тела" byTime />}
        <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <Stepper label="Вес, кг" value={kg} onChange={setKg} step={0.1} min={30} max={300} decimal what="Впишите допустимый вес" unit=" кг" />
          <div className="grid grid-cols-2 gap-2">
            <input type="date" className="input" aria-label="Дата взвешивания" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
            <button className="btn btn-main" disabled={busy}>{busy ? "Сохраняем" : "Записать"}</button>
          </div>
          {error && <p role="alert" className="text-danger">{error}</p>}
        </form>
        {rows.length > 0 && (
          <details className="mt-3">
            <summary className="min-h-11 content-center font-semibold text-accent-ink">Все записи</summary>
            <ul className="divide-y divide-line">
              {rows.map((r, i) => {
                const d = i ? r.kg - rows[i - 1].kg : 0;
                return (
                  <li key={r.id} className="flex items-center gap-3 py-1">
                    <span className="flex-1 text-muted">{fmtDate(r.date)}</span>
                    <span className="text-sm">{Math.abs(d) > 0.04 && `${d > 0 ? "▲ +" : "▼ −"}${fmt(Math.abs(d))}`}</span>
                    <b>{fmt(r.kg)} кг</b>
                    <ActionButton className="icon-btn" label={`Удалить запись за ${fmtDate(r.date)}`} action={deleteBodyWeight.bind(null, r.id)} confirm={{ title: "Удалить запись?", text: `${fmtDate(r.date)}: ${fmt(r.kg)} кг.`, yes: "Удалить" }}><Trash2 size={18} aria-hidden /></ActionButton>
                  </li>
                );
              }).reverse()}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}
