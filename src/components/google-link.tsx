"use client";
import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { confirmEmail, sendEmailCode } from "@/actions/auth";
import { GoogleIcon, openGoogle } from "./google";

/** Привязка Google к аккаунту с паролем. Сначала подтверждаем, что почта принадлежит человеку. */
export function GoogleLink({ email, linked, verified, failed }: { email: string; linked: boolean; verified: boolean; failed: boolean }) {
  const [step, setStep] = useState<"start" | "code">("start");
  const [code, setCode] = useState("");
  const [error, setError] = useState(failed ? `Google не привязался. Выберите в окне Google тот же адрес: ${email}` : "");
  const [busy, start] = useTransition();
  if (linked) return (
    <p className="card flex items-center gap-3"><GoogleIcon /><span className="flex-1"><b className="block">Google привязан</b><span className="text-sm text-muted">Можно входить без пароля</span></span>
      <span className="grid size-8 flex-none place-items-center rounded-full bg-up text-surface"><Check size={20} strokeWidth={3} aria-hidden /></span></p>
  );
  const run = (fn: () => Promise<string | undefined>) => start(async () => {
    setError("");
    try { const e = await fn(); if (e) setError(e); } catch { setError("Не получилось. Проверьте интернет и попробуйте ещё раз."); }
  });
  const link = async () => { await openGoogle("link-social", "/profile", "/profile?google=failed"); return undefined; };
  const send = async () => { const r = await sendEmailCode(); if (!r.error) setStep("code"); return r.error; };
  return (
    <div className="card space-y-4">
      <p className="text-muted">{step === "code" ? <>Отправили код на <b className="break-all text-text">{email}</b>. Проверьте и папку «Спам».</>
        : verified ? "Привяжите Google, чтобы входить без пароля." : "Привяжите Google, чтобы входить без пароля. Сначала подтвердим почту: пришлём на неё код."}</p>
      {step === "code" ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await confirmEmail(code); return r.error ?? link(); }); }}>
          <label className="label" htmlFor="email-code">Код из письма</label>
          <input id="email-code" className="input num !text-3xl tracking-widest" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          <button className="btn btn-main w-full" disabled={busy || code.length < 6}>{busy ? "Проверяем" : "Подтвердить и открыть Google"}</button>
          <button type="button" className="btn w-full" disabled={busy} onClick={() => run(send)}>Отправить код ещё раз</button>
        </form>
      ) : (
        <button type="button" className="btn w-full" disabled={busy} onClick={() => run(verified ? link : send)}><GoogleIcon />{busy ? "Подождите" : verified ? "Привязать Google" : "Получить код и привязать"}</button>
      )}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
