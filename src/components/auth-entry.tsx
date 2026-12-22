"use client";
import { Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Collapse } from "./collapse";
import { GoogleIcon, openGoogle } from "./google";

/** Первый выбор на входе и регистрации: Google одной кнопкой или форма с почтой. */
export function AuthEntry({ children, initial = false }: { children: React.ReactNode; initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const form = useRef<HTMLDivElement>(null);
  // После раскрытия сразу можно печатать; на странице, открытой с формой, фокус не трогаем
  useEffect(() => {
    if (!open || initial) return;
    const t = setTimeout(() => form.current?.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus(), 60);
    return () => clearTimeout(t);
  }, [open, initial]);
  async function google() {
    setBusy(true);
    setError("");
    try {
      await openGoogle("sign-in/social", "/", "/auth/sign-in?google=failed");
    } catch {
      setError("Не получилось открыть вход через Google. Попробуйте ещё раз.");
      setBusy(false);
    }
  }
  return (
    <div>
      <button type="button" className="btn !min-h-14 w-full !bg-text text-lg !text-bg" onClick={google} disabled={busy}>
        <GoogleIcon />{busy ? "Открываем Google" : "Продолжить с Google"}
      </button>
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
      {!open && (
        <button type="button" className="btn mt-3 !min-h-14 w-full text-lg" aria-expanded={false} onClick={() => setOpen(true)}>
          <Mail size={22} aria-hidden />Продолжить с почтой
        </button>
      )}
      <div className="-mx-1.5"><Collapse open={open}><div ref={form} className="px-1.5 pb-1.5 pt-5">{children}</div></Collapse></div>
    </div>
  );
}
