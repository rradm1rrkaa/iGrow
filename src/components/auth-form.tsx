"use client";
import { useActionState } from "react";
import type { FormState } from "@/actions/auth";

export function AuthForm({ action, submit, pendingText, email, password, token, children }: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  submit: string; pendingText: string;
  email?: boolean; password?: "current-password" | "new-password"; token?: string;
  children?: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, {});
  if (state.ok) return <p role="status" className="card">{state.ok}</p>;
  return (
    <form action={run} className="space-y-4">
      {email && (
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" maxLength={254} autoComplete="email" required defaultValue={state.email} key={state.email} />
        </div>
      )}
      {password && (
        <div>
          <label className="label" htmlFor="password">{password === "new-password" ? "Пароль, от 8 символов" : "Пароль"}</label>
          <input className="input" id="password" name="password" type="password" maxLength={128} autoComplete={password} required minLength={password === "new-password" ? 8 : undefined} />
        </div>
      )}
      {token && <input type="hidden" name="token" value={token} />}
      {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      <button className="btn btn-main w-full text-lg" disabled={pending}>{pending ? pendingText : submit}</button>
      {children}
    </form>
  );
}
