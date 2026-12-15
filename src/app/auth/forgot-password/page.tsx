import type { Metadata } from "next";
import Link from "next/link";
import { forgotPassword } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Восстановление пароля" };

export default function Page() {
  return (
    <>
      <h1 className="h1 mb-3">Новый пароль</h1>
      <p className="mb-6 text-muted">Пришлём ссылку для смены пароля на вашу почту.</p>
      <AuthForm action={forgotPassword} submit="Отправить ссылку" pendingText="Отправляем" email />
      <p className="pt-5"><Link className="link" href="/auth/sign-in">Вернуться ко входу</Link></p>
    </>
  );
}
