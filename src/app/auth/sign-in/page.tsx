import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/actions/auth";
import { AuthEntry } from "@/components/auth-entry";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Вход" };

export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string; google?: string; mail?: string }> }) {
  const { reset, google, mail } = await searchParams;
  return (
    <>
      <h1 className="h2 mb-4 text-center">Вход</h1>
      {reset && <p role="status" className="mb-4">Пароль изменён. Войдите с новым.</p>}
      {google === "failed" && <p role="alert" className="mb-4 text-danger">Google не подошёл. Если вы регистрировались с паролем, войдите по нему и привяжите Google в профиле.</p>}
      <AuthEntry initial={!!(reset || google || mail)}>
        <AuthForm action={signIn} submit="Войти" pendingText="Входим" email password="current-password">
          <p className="text-center"><Link className="link inline-block py-2" href="/auth/forgot-password">Забыли пароль?</Link></p>
        </AuthForm>
      </AuthEntry>
      <p className="mt-4 text-center">Нет аккаунта? <Link className="link inline-block py-2" href="/auth/sign-up">Зарегистрироваться</Link></p>
    </>
  );
}
