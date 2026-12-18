"use client";
import { usePathname } from "next/navigation";
import { Plate } from "./plate";
import { Quote } from "./quote";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** С этой ширины сайт показывается внутри телефона. То же число в скрипте layout.tsx. */
export const STAGE_QUERY = "(min-width: 1024px) and (min-height: 560px)";
/** Ставит метку до первой отрисовки, чтобы страница не мигала широкой версией. */
export const stageScript = `try{var d=document.documentElement;if(self!==top)d.dataset.framed="";else if(matchMedia("${STAGE_QUERY}").matches)d.dataset.stage=""}catch(e){}`;

const never = () => () => {};
const W = 440, H = 956, BEZEL = 14;

/** На широком экране вместо страницы рисует телефон, а внутри него открывает тот же адрес. */
export function DesktopStage({ children }: { children: React.ReactNode }) {
  const mode = useSyncExternalStore(never, () => ("stage" in document.documentElement.dataset ? "stage" : "framed" in document.documentElement.dataset ? "framed" : "plain"), () => "plain");
  useEffect(() => {
    if (self !== top) return;
    // Окно перешло границу ширины: открываем подходящий вид на том же адресе
    const q = matchMedia(STAGE_QUERY), reload = () => location.reload();
    q.addEventListener("change", reload);
    return () => q.removeEventListener("change", reload);
  }, []);
  if (mode === "stage") return <Stage />;
  return <><div className="app-root">{children}</div>{mode === "framed" && <FrameSync />}</>;
}

function Stage() {
  const [size, setSize] = useState<{ scale: number; height: number } | null>(null);
  const [src] = useState(() => location.pathname + location.search + location.hash);
  useEffect(() => {
    const fit = () => {
      const free = innerHeight - 40;
      // Ниже 0.8 текст мелкий: на невысоких экранах укорачиваем телефон, а не уменьшаем дальше
      const scale = Math.min(1, Math.max(0.8, free / (H + BEZEL * 2)));
      setSize({ scale, height: Math.min(H, free / scale - BEZEL * 2) });
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);
  return (
    <div className="stage">
      <Plate className="stage-plate" />
      <section className="stage-text">
        <p className="num text-[clamp(6rem,12vw,11rem)] brand">iGrow</p>
        <p className="num mt-5 text-[clamp(2rem,3.4vw,3.25rem)] !leading-none">Дневник тренировок, который помнит каждый подход</p>
        <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted">Соберите программу или возьмите готовую, тренируйтесь с таймером отдыха и смотрите, как растут рабочие веса. Калории и самочувствие рядом, в том же приложении.</p>
        <Quote className="num mt-8 max-w-[24ch] text-3xl" />
      </section>
      {size && (
        <div className="flex-none" style={{ width: (W + BEZEL * 2) * size.scale, height: (size.height + BEZEL * 2) * size.scale }}>
          <div className="phone" style={{ width: W + BEZEL * 2, height: size.height + BEZEL * 2, padding: BEZEL, transform: `scale(${size.scale})` }}>
            <iframe src={src} title="iGrow" className="phone-screen" allow="screen-wake-lock; autoplay" />
            <span className="phone-island" aria-hidden />
            <span className="phone-home" aria-hidden />
          </div>
        </div>
      )}
    </div>
  );
}

/** Внутри телефона: строка состояния и общий адрес с внешней страницей, чтобы работало обновление. */
function FrameSync() {
  const path = usePathname();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      // Родной метод, а не обёртка роутера: внешней странице переход делать не нужно
      top!.window.History.prototype.replaceState.call(top!.history, top!.history.state, "", location.pathname + location.search);
      top!.document.title = document.title;
    }, 150);
    return () => clearTimeout(t);
  }, [path]);
  useEffect(() => {
    const tick = () => { if (ref.current) ref.current.textContent = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }); };
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={`status-bar ${path.startsWith("/auth") ? "text-white" : "bg-bg"}`} aria-hidden>
      <span ref={ref} />
      <svg viewBox="0 0 58 16" width="58" height="16" fill="currentColor">
        <rect x="0" y="10" width="4" height="5" rx="1" /><rect x="6" y="7" width="4" height="8" rx="1" /><rect x="12" y="4" width="4" height="11" rx="1" /><rect x="18" y="1" width="4" height="14" rx="1" />
        <rect x="29" y="1.5" width="24" height="13" rx="4" fill="none" stroke="currentColor" strokeOpacity=".5" /><rect x="31" y="3.5" width="20" height="9" rx="2.5" /><rect x="54.5" y="5.5" width="2" height="5" rx="1" opacity=".5" />
      </svg>
    </div>
  );
}
