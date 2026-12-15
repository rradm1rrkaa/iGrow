"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/** Ряд чипов: на телефоне листается пальцем, на компьютере колесом и стрелками. Выбранный чип сам встаёт в видимую часть. */
export function ChipRow({ options, value, onChange, label }: {
  options: readonly (readonly [id: string, label: string])[]; value: string; onChange: (id: string) => void; label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (el) setMore({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    const el = ref.current!;
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    // Слушатель не пассивный: иначе вместе с рядом поедет страница
    const wheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { seen.disconnect(); el.removeEventListener("wheel", wheel); };
  }, [measure]);
  useEffect(() => {
    const el = ref.current!, chip = el.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (chip) el.scrollTo({ left: chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [value]);
  const go = (dir: number) => ref.current!.scrollBy({ left: dir * ref.current!.clientWidth * 0.7, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-text text-bg [@media(hover:hover)]:grid";
  return (
    <div className="relative">
      {more.left && <button type="button" tabIndex={-1} className={`${arrow} left-0`} aria-label={`${label}: листать назад`} onClick={() => go(-1)}><ChevronLeft size={22} aria-hidden /></button>}
      <div ref={ref} onScroll={measure} className="no-bar relative flex gap-2 overflow-x-auto overscroll-x-contain py-1" role="group" aria-label={label}>
        {options.map(([id, text]) => <button key={id} type="button" className="chip flex-none" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}
      </div>
      {more.right && <button type="button" tabIndex={-1} className={`${arrow} right-0`} aria-label={`${label}: листать вперёд`} onClick={() => go(1)}><ChevronRight size={22} aria-hidden /></button>}
    </div>
  );
}
