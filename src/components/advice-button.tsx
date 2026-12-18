"use client";
import { Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { wellbeingAdvice } from "@/actions/coach";

/** Совет ИИ-тренера к отметке самочувствия. Готовый совет хранится в записи. */
export function AdviceButton({ logId, advice }: { logId: string; advice: string | null }) {
  const [text, setText] = useState(advice ?? "");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  if (text) return <p className="appear mt-2 whitespace-pre-line rounded-2xl bg-surface p-4"><b className="block text-sm text-muted">Совет ИИ-тренера</b>{text}</p>;
  return (
    <>
      <button type="button" className="btn btn-sm mt-2" disabled={busy} onClick={() => start(async () => {
        setError("");
        try { const r = await wellbeingAdvice(logId); if (r.error) setError(r.error); else setText(r.advice ?? ""); } catch { setError("Нет связи с сервером"); }
      })}>
        <Sparkles size={18} aria-hidden />{busy ? "Тренер думает…" : "Совет ИИ-тренера"}
      </button>
      {error && <p role="alert" className="mt-1 text-sm font-semibold text-danger">{error}</p>}
    </>
  );
}
