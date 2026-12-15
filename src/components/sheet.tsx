"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** Нижняя шторка на нативном dialog: фокус, Esc и затемнение работают сами. Монтируется только открытой. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 className="h2 pt-2">{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть"><X size={24} aria-hidden /></button>
      </div>
      {children}
    </dialog>
  );
}

export function Confirm({ title, text, yes, onYes, onClose, busy }: { title: string; text: string; yes: string; onYes: () => void; onClose: () => void; busy?: boolean }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="mb-5 text-muted">{text}</p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn" onClick={onClose}>Отмена</button>
        <button type="button" className="btn btn-danger" onClick={onYes} disabled={busy}>{yes}</button>
      </div>
    </Sheet>
  );
}
