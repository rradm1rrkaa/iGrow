"use client";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { parseNum } from "@/lib/format";
import type { Timer } from "./draft";

let audio: AudioContext | null = null;
/** Браузер разрешает звук только после нажатия, поэтому зовём из обработчиков кнопок. */
export function unlockSound() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* без звука останется вибрация */ }
}
function ring() {
  navigator.vibrate?.([300, 120, 300, 120, 500]);
  if (!audio) return;
  [0, 0.28, 0.56].forEach((t, i) => {
    const o = audio!.createOscillator(), g = audio!.createGain(), at = audio!.currentTime + t;
    o.frequency.value = i === 2 ? 1175 : 880;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + (i === 2 ? 0.6 : 0.2));
    o.connect(g).connect(audio!.destination);
    o.start(at); o.stop(at + 0.65);
  });
}
export const startTimer = (sec: number): Timer => ({ total: sec * 1000, endsAt: Date.now() + sec * 1000, left: sec * 1000 });
const clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const R = 88, C = 2 * Math.PI * R;

export function RestTimer({ timer, onChange, onClose }: { timer: Timer; onChange: (t: Timer) => void; onClose: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const [custom, setCustom] = useState("");
  const rung = useRef<number | null>(null);
  const left = timer.endsAt === null ? timer.left : Math.max(0, timer.endsAt - now);
  const over = timer.endsAt !== null && left === 0;

  useEffect(() => {
    if (timer.endsAt === null) return;
    const ends = timer.endsAt;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= ends && rung.current !== ends) {
        rung.current = ends;
        if (t - ends < 60_000) ring(); // после долгой блокировки экрана молча показываем «Отдых окончен»
      }
    };
    const id = setInterval(tick, 200);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [timer.endsAt]);

  const set = (t: Timer) => { unlockSound(); setNow(Date.now()); onChange(t); };
  const shift = (sec: number) => {
    const next = Math.max(0, left + sec * 1000), total = Math.max(timer.total, next);
    set({ total, left: next, endsAt: timer.endsAt === null ? null : Date.now() + next });
  };
  const sec = parseNum(custom);
  const valid = sec !== null && sec >= 5 && sec <= 3600;
  return (
    <section aria-label="Таймер отдыха" className="card">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn btn-sm num !text-2xl" onClick={() => shift(-15)} aria-label="Минус 15 секунд">−15</button>
        <div className="relative size-44">
          <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
            {Array.from({ length: 60 }, (_, i) => <line key={i} x1="100" y1={i % 5 ? 3 : 1} x2="100" y2={i % 5 ? 6 : 8} transform={`rotate(${i * 6} 100 100)`} stroke="var(--muted)" strokeOpacity={i % 5 ? 0.4 : 0.9} strokeWidth="1.5" />)}
            <circle cx="100" cy="100" r={R - 6} fill="none" stroke="var(--raised)" strokeWidth="12" />
            <circle cx="100" cy="100" r={R - 6} fill="none" stroke="var(--accent)" strokeWidth="12" strokeLinecap="round" pathLength={C}
              strokeDasharray={C} strokeDashoffset={C * (1 - (timer.total ? Math.min(1, left / timer.total) : 0))} opacity={left === 0 ? 0 : 1} />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            {over ? <span className="h2 max-w-28 text-accent-ink" role="alert">Отдых окончен</span>
              : <span className="num text-6xl" role="timer" aria-label={`Осталось ${clock(left)}`}>{clock(left)}</span>}
          </div>
        </div>
        <button type="button" className="btn btn-sm num !text-2xl" onClick={() => shift(15)} aria-label="Плюс 15 секунд">+15</button>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[1, 2, 3].map((m) => <button key={m} type="button" className="btn btn-sm" onClick={() => set(startTimer(m * 60))}>{m} мин</button>)}
        <button type="button" className="btn btn-sm" disabled={over} onClick={() => set(timer.endsAt === null ? { ...timer, endsAt: Date.now() + timer.left } : { ...timer, left, endsAt: null })}>
          {timer.endsAt === null ? <><Play size={18} aria-hidden />Пуск</> : <><Pause size={18} aria-hidden />Пауза</>}
        </button>
        <button type="button" className="btn btn-sm" onClick={() => set({ total: timer.total, left: timer.total, endsAt: null })}><RotateCcw size={18} aria-hidden />Сброс</button>
        <button type="button" className="btn btn-sm" onClick={onClose}>Скрыть</button>
      </div>
      <form className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (valid) { set(startTimer(Math.round(sec))); setCustom(""); } }}>
        <input className="input !min-h-11" inputMode="numeric" placeholder="Своё время, секунд" aria-label="Своё время в секундах, от 5 до 3600" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))} />
        <button className="btn btn-sm" disabled={!valid}>Запустить</button>
      </form>
    </section>
  );
}
