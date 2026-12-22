import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/actions/auth";
import { AuthEntry } from "@/components/auth-entry";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Регистрация" };

export default function Page() {
  return (
    <>
      <h1 className="h2 mb-4 text-center">Регистрация</h1>
      <AuthEntry>
        <AuthForm action={signUp} submit="Создать аккаунт" pendingText="Создаём" email password="new-password" />
      </AuthEntry>
      <p className="mt-4 text-center">Уже есть аккаунт? <Link className="link inline-block py-2" href="/auth/sign-in">Войти</Link></p>
      <p className="mt-1 text-center text-sm text-muted">Регистрируясь, вы принимаете соглашение и политику конфиденциальности.</p>
    </>
  );
}
