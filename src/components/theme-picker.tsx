"use client";
import { useState, useTransition } from "react";
import { setTheme } from "@/actions/profile";
import { THEMES } from "@/lib/themes";

export function ThemePicker({ current }: { current: string }) {
  const [active, setActive] = useState(current);
  const [, start] = useTransition();
  function pick(t: (typeof THEMES)[number]) {
    setActive(t.id);
    document.documentElement.setAttribute("data-theme", t.id);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.bg);
    start(() => setTheme(t.id));
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      {THEMES.map((t) => (
        <button key={t.id} type="button" aria-pressed={active === t.id} onClick={() => pick(t)}
          className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 bg-surface p-3 text-left text-sm font-semibold ${active === t.id ? "border-accent-ink" : "border-transparent"}`}>
          <svg viewBox="0 0 32 32" className="size-8 flex-none" aria-hidden>
            <circle cx="16" cy="16" r="15" fill={t.bg} stroke="currentColor" strokeOpacity=".3" /><path d="M16 1a15 15 0 0 1 0 30z" fill={t.accent} />
          </svg>
          {t.name}
        </button>
      ))}
    </div>
  );
}
