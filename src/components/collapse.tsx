"use client";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

/** Плавное раскрытие через grid-template-rows: высоту содержимого знать не нужно. */
export function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div className={`collapse-grid ${open ? "is-open" : ""}`} inert={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** Карточка, которая раскрывается по нажатию на заголовок. */
export function Fold({ summary, children, initial = false }: { summary: React.ReactNode; children: React.ReactNode; initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="card !p-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 rounded-3xl p-5 text-left">
        <span className="min-w-0 flex-1">{summary}</span>
        <ChevronDown size={20} aria-hidden className={`flex-none text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <Collapse open={open}><div className="px-5 pb-5">{children}</div></Collapse>
    </div>
  );
}
