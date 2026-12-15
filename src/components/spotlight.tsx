"use client";
import { useEffect, useRef } from "react";

/** Раздел, к которому ведёт ссылка с #id: страница плавно доезжает до него, рамка загорается и гаснет. */
export function Spotlight({ id, children }: { id: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const show = () => {
      if (location.hash !== `#${id}`) return;
      el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      el.classList.add("spotlight");
      // Убираем метку из адреса: после сохранения или обновления рамка не загорится снова
      history.replaceState(history.state, "", location.pathname);
    };
    const t = setTimeout(show, 80);
    const off = setTimeout(() => el.classList.remove("spotlight"), 3200);
    return () => { clearTimeout(t); clearTimeout(off); };
  }, [id]);
  return <section ref={ref} className="scroll-mt-6">{children}</section>;
}
