"use client";
import { ProfileIcon } from "./shop-icon";
import { ChartNoAxesColumnIncreasing, ClipboardList, Dumbbell, Flame, House, MessageCircleQuestion, Weight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Equipped } from "@/data/shop";
import { ThemeToggle } from "./theme";

const items = [
  { href: "/", label: "Главная", Icon: House },
  { href: "/exercises", label: "Упражнения", Icon: Dumbbell },
  { href: "/program", label: "Программа", Icon: ClipboardList },
  { href: "/progress", label: "Прогресс", Icon: ChartNoAxesColumnIncreasing },
  { href: "/calories", label: "Калории", Icon: Flame },
];

export function Shell({ children, theme, coins, equipped }: { children: React.ReactNode; theme: string; coins: number; equipped: Equipped }) {
  const path = usePathname();
  // В тренировке всё внимание подходу: ни шапки, ни вкладок
  if (path === "/workout") return <main className="mx-auto max-w-[560px] px-4 pb-8 pt-[calc(.75rem+var(--sat))]">{children}</main>;
  return (
    <>
      {equipped.effect && <span hidden data-effect={equipped.effect} />}
      <header className="mx-auto flex max-w-[560px] items-center justify-between px-4 pt-[calc(.75rem+var(--sat))]">
        <Link href="/" className="num py-2 text-3xl text-accent-ink">iGrow</Link>
        <div className="flex gap-2">
          <Link href="/shop" className={`btn btn-sm num !px-3 !text-xl ${path === "/shop" ? "btn-main" : "!bg-surface"}`} aria-label={`Гирьки: ${coins}. Задания и магазин`} aria-current={path === "/shop" ? "page" : undefined}><Weight size={18} aria-hidden />{coins}</Link>
          <ThemeToggle current={theme} />
          <Link href="/coach" className={`icon-btn ${path === "/coach" ? "bg-accent !text-on-accent" : "bg-surface"}`} aria-label="ИИ-тренер" aria-current={path === "/coach" ? "page" : undefined}><MessageCircleQuestion size={22} aria-hidden /></Link>
          <Link href="/profile" className="icon-btn bg-surface" aria-label="Профиль"><ProfileIcon id={equipped.icon} /></Link>
        </div>
      </header>
      <main className="mx-auto max-w-[560px] px-4 pb-[calc(7rem+var(--sab))] pt-4">{children}</main>
      <nav aria-label="Основное меню" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg pb-[var(--sab)]">
        <ul className="mx-auto grid max-w-[560px] grid-cols-5">
          {items.map(({ href, label, Icon }) => {
            const on = href === "/" ? path === "/" || path === "/wellbeing" : path.startsWith(href) || (href === "/progress" && path.startsWith("/history"));
            return (
              <li key={href}>
                <Link href={href} aria-current={on ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[.6875rem] font-semibold ${on ? "text-text" : "text-muted"}`}>
                  <span className={`grid h-8 w-12 place-items-center rounded-full ${on ? "bg-accent text-on-accent" : ""}`}><Icon size={21} aria-hidden /></span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
