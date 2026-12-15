"use client";
import { useEffect, useState } from "react";
import { PHRASES } from "@/data/phrases";

/** Новая фраза при каждом открытии; прошлая запоминается, поэтому подряд не повторяется. */
export function Phrase() {
  const [text, setText] = useState("");
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      let prev = -1;
      try { prev = Number(localStorage.getItem("igrow:phrase") ?? -1); } catch { /* без памяти просто случайная */ }
      let i = Math.floor(Math.random() * (PHRASES.length - 1));
      if (i >= prev && prev >= 0) i++;
      try { localStorage.setItem("igrow:phrase", String(i)); } catch { /* не страшно */ }
      setText(PHRASES[i]);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return <p className="mt-2 min-h-12 text-muted">{text}</p>;
}
