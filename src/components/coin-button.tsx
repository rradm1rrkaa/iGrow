"use client";
import { useState, useTransition } from "react";

/** Кнопка награды или покупки: ждёт сервер и показывает его отказ. */
export function CoinButton({ action, children, className = "", disabled, label }: {
  action: () => Promise<{ error?: string }>; children: React.ReactNode; className?: string; disabled?: boolean; label?: string;
}) {
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="flex-none text-right">
      <button type="button" className={`btn btn-sm ${className}`} aria-label={label} disabled={busy || disabled} onClick={() => start(async () => {
        try { setError((await action()).error ?? ""); } catch { setError("Нет связи с сервером"); }
      })}>{children}</button>
      {error && <span role="alert" className="mt-1 block max-w-36 text-sm text-danger">{error}</span>}
    </span>
  );
}
