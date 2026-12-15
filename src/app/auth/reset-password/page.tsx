import type { Metadata } from "next";
import Link from "next/link";
import { resetPassword } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Смена пароля" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <>
        <h1 className="h1 mb-3">Ссылка не работает</h1>
        <p className="mb-6 text-muted">Она устарела или уже использована.</p>
        <Link className="btn btn-main w-full" href="/auth/forgot-password">Запросить новую</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="h1 mb-6">Смена пароля</h1>
      <AuthForm action={resetPassword} submit="Сохранить пароль" pendingText="Сохраняем" password="new-password" token={token} />
    </>
  );
}
