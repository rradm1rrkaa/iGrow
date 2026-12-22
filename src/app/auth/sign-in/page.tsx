import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { SocialSignIn } from "@/components/social-sign-in";

export const metadata: Metadata = { title: "Вход" };

export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string; google?: string }> }) {
  const { reset, google } = await searchParams;
  return (
    <>
      <h1 className="h1 mb-6">Вход</h1>
      {reset && <p role="status" className="mb-4">Пароль изменён. Войдите с новым.</p>}
      {google === "failed" && <p role="alert" className="mb-4 text-danger">Google не подошёл. Если вы регистрировались с паролем, войдите по нему и привяжите Google в профиле.</p>}
      <AuthForm action={signIn} submit="Войти" pendingText="Входим" email password="current-password">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-3 pt-2">
          <Link className="link py-2" href="/auth/sign-up">Создать аккаунт</Link>
          <Link className="link py-2" href="/auth/forgot-password">Забыли пароль?</Link>
        </div>
      </AuthForm>
      <SocialSignIn />
    </>
  );
}
