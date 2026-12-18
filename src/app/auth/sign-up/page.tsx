import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { SocialSignIn } from "@/components/social-sign-in";

export const metadata: Metadata = { title: "Регистрация" };

export default function Page() {
  return (
    <>
      <h1 className="h1 mb-6">Регистрация</h1>
      <AuthForm action={signUp} submit="Создать аккаунт" pendingText="Создаём" email password="new-password">
        <p className="pt-2">Уже есть аккаунт? <Link className="link" href="/auth/sign-in">Войти</Link></p>
      </AuthForm>
      <SocialSignIn />
      <p className="mt-6 text-sm text-muted">Регистрируясь, вы принимаете <Link className="link" href="/terms">пользовательское соглашение</Link> и <Link className="link" href="/privacy">политику конфиденциальности</Link>.</p>
    </>
  );
}
