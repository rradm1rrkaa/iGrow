"use client";
import { Moon, Sun } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { setSnow, setTheme } from "@/actions/profile";
import { getTheme, THEMES } from "@/lib/themes";

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
/** Источник правды один: атрибут на <html>. Кнопка в шапке и выбор в профиле всегда совпадают. */
const useTheme = (initial: string) => getTheme(useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme, () => initial));

function apply(id: string) {
  const t = getTheme(id);
  document.documentElement.setAttribute("data-theme", t.id);
  // Сайт открыт внутри телефона на компьютере: страница вокруг меняется вместе с ним
  if (parent !== self) parent.document.documentElement.setAttribute("data-theme", t.id);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.bg);
  listeners.forEach((l) => l());
  setTheme(t.id).catch(() => { /* без сети тема держится до перезагрузки */ });
}

export function ThemeToggle({ current }: { current: string }) {
  const t = useTheme(current);
  return (
    <button type="button" className="icon-btn bg-surface" aria-label={t.dark ? "Включить светлую тему" : "Включить тёмную тему"} onClick={() => apply(t.pair)}>
      {t.dark ? <Sun size={22} aria-hidden /> : <Moon size={22} aria-hidden />}
    </button>
  );
}

export function ThemePicker({ current }: { current: string }) {
  const active = useTheme(current);
  return (
    <div className="grid grid-cols-2 gap-3">
      {THEMES.map((t) => (
        <button key={t.id} type="button" aria-pressed={active.id === t.id} onClick={() => apply(t.id)}
          className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 bg-surface p-3 text-left text-sm font-semibold ${active.id === t.id ? "border-accent-ink" : "border-transparent"}`}>
          <svg viewBox="0 0 32 32" className="size-8 flex-none" aria-hidden>
            <circle cx="16" cy="16" r="15" fill={t.bg} stroke="currentColor" strokeOpacity=".3" /><path d="M16 1a15 15 0 0 1 0 30z" fill={t.accent} />
          </svg>
          {t.name}
        </button>
      ))}
    </div>
  );
}

/** Снег можно выключить, не меняя тему. */
export function SnowToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <button type="button" role="switch" aria-checked={on} className="card mt-3 flex w-full items-center justify-between gap-3 !py-4 text-left font-semibold" onClick={() => {
      const next = !on;
      setOn(next);
      document.documentElement.dataset.snow = next ? "on" : "off";
      if (parent !== self) parent.document.documentElement.dataset.snow = next ? "on" : "off";
      setSnow(next).catch(() => { /* без сети держится до перезагрузки */ });
    }}>
      Падающий снег
      <span className={`flex h-8 w-14 flex-none rounded-full p-1 ${on ? "justify-end bg-accent" : "justify-start bg-raised"}`} aria-hidden><span className={`size-6 rounded-full ${on ? "bg-on-accent" : "bg-muted"}`} /></span>
    </button>
  );
}
