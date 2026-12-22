"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { authUser } from "@/db/auth-schema";
import { requireUser } from "@/lib/session";
import { auth } from "@/lib/auth/server";

export type FormState = { error?: string; ok?: string; email?: string; taken?: boolean };

const Email = z.string().trim().toLowerCase().pipe(z.email("Проверьте email: похоже, в нём опечатка"));
const Password = z.string().min(8, "Пароль должен быть не короче 8 символов").max(128, "Пароль слишком длинный");

/** Библиотека отдаёт занятую почту как общую ошибку проверки, поэтому смотрим и на текст. */
const isTaken = (e: { code?: string; message?: string }) => /already.?exists|email_exists/i.test(`${e.code} ${e.message}`);

function explain(error: { code?: string; message?: string; status?: number }) {
  // Neon Auth отдаёт коды и в своём стиле (invalid_credentials), и в стиле Better Auth (USER_ALREADY_EXISTS)
  const code = (error.code ?? "").toLowerCase();
  if (code === "invalid_credentials" || code === "invalid_email_or_password") return "Неверный email или пароль.";
  if (code.includes("token") || code === "bad_jwt") return "Ссылка устарела. Запросите новую.";
  if (error.status === 429) return "Слишком много попыток. Подождите минуту и попробуйте снова.";
  console.error("auth error", code, error.status, error.message);
  return "Не получилось. Проверьте интернет и попробуйте ещё раз.";
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const raw = String(form.get("email") ?? "");
  const email = Email.safeParse(raw);
  if (!email.success) return { error: email.error.issues[0].message, email: raw };
  const password = Password.safeParse(form.get("password"));
  if (!password.success) return { error: password.error.issues[0].message, email: raw };
  const { error } = await auth.signUp.email({ email: email.data, password: password.data, name: email.data.split("@")[0] });
  if (error) return isTaken(error) ? { taken: true, email: raw } : { error: explain(error), email: raw };
  redirect("/onboarding");
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const raw = String(form.get("email") ?? "");
  const email = Email.safeParse(raw);
  if (!email.success) return { error: email.error.issues[0].message, email: raw };
  const { error } = await auth.signIn.email({ email: email.data, password: String(form.get("password") ?? "") });
  if (error) return { error: explain(error), email: raw };
  redirect("/");
}

export async function signOut() {
  await auth.signOut();
  redirect("/auth/sign-in");
}

export async function forgotPassword(_: FormState, form: FormData): Promise<FormState> {
  const raw = String(form.get("email") ?? "");
  const email = Email.safeParse(raw);
  if (!email.success) return { error: email.error.issues[0].message, email: raw };
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  const { error } = await auth.requestPasswordReset({ email: email.data, redirectTo: `${proto}://${host}/auth/reset-password` });
  if (error) return { error: explain(error), email: raw };
  return { ok: "Если такой аккаунт есть, письмо со ссылкой уже отправлено. Проверьте и папку «Спам»." };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = Password.safeParse(form.get("password"));
  if (!password.success) return { error: password.error.issues[0].message };
  const { error } = await auth.resetPassword({ newPassword: password.data, token: String(form.get("token") ?? "") });
  if (error) return { error: explain(error) };
  redirect("/auth/sign-in?reset=1");
}

/** Удаляет аккаунт и все данные: тренировки, программы, питание и прочее удаляются каскадом. */
export async function deleteAccount() {
  const { id } = await requireUser();
  await db.batch([
    db.execute(sql`delete from neon_auth.session where "userId" = ${id}`),
    db.execute(sql`delete from neon_auth.account where "userId" = ${id}`),
    db.delete(authUser).where(eq(authUser.id, id)),
  ]);
  await auth.signOut().catch(() => {});
  redirect("/auth/sign-up");
}

// В типах библиотеки этот раздел не описан, хотя методы есть
type Reply = Promise<{ error: { code?: string; message?: string; status?: number } | null }>;
const otp = auth.emailOtp as { sendVerificationOtp(p: { email: string; type: "email-verification" }): Reply; verifyEmail(p: { email: string; otp: string }): Reply };

/** Код подтверждения уходит только на почту из сессии. */
export async function sendEmailCode(): Promise<{ error?: string }> {
  const { email } = await requireUser();
  const { error } = await otp.sendVerificationOtp({ email, type: "email-verification" });
  return error ? { error: explain(error) } : {};
}

export async function confirmEmail(code: string): Promise<{ error?: string }> {
  const { email } = await requireUser();
  if (!/^\d{6}$/.test(String(code))) return { error: "Код состоит из 6 цифр" };
  const { error } = await otp.verifyEmail({ email, otp: code });
  if (!error) return {};
  if (error.status === 429) return { error: explain(error) };
  return { error: "Код не подошёл или устарел. Проверьте цифры или отправьте новый." };
}
