"use client";
import { useState, useTransition } from "react";
import { Confirm } from "./sheet";

/** Кнопка серверного действия: состояние ожидания и, если нужно, подтверждение. */
export function ActionButton({ action, children, className = "btn", confirm, label }: {
  action: () => Promise<unknown>; children: React.ReactNode; className?: string; label?: string;
  confirm?: { title: string; text: string; yes: string };
}) {
  const [busy, start] = useTransition();
  const [ask, setAsk] = useState(false);
  const run = () => start(async () => { await action(); setAsk(false); });
  return (
    <>
      <button type="button" className={className} aria-label={label} disabled={busy} onClick={() => (confirm ? setAsk(true) : run())}>{children}</button>
      {ask && confirm && <Confirm {...confirm} busy={busy} onYes={run} onClose={() => setAsk(false)} />}
    </>
  );
}
