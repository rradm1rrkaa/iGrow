"use client";
import { useState } from "react";
import { GoogleIcon, openGoogle } from "./google";

/** Вход через Google. После входа приложение само отправит нового человека на анкету. */
export function SocialSignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
    <div className="mt-5 space-y-3">
      <p className="text-center text-muted">или</p>
      <button type="button" className="btn w-full border border-line bg-surface text-lg" onClick={google} disabled={busy}>
        <GoogleIcon />
        {busy ? "Открываем Google" : "Войти через Google"}
      </button>
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
