"use client";
import { useEffect } from "react";

/** Подключает офлайн-режим. В разработке выключен, чтобы кэш не мешал. */
export function Pwa() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
