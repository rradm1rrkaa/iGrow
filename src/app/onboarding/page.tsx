import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/actions/auth";
import { ProfileForm } from "@/components/profile-form";
import { getProfile } from "@/lib/session";

export const metadata: Metadata = { title: "О себе" };

export default async function Page() {
  if (await getProfile()) redirect("/");
  return (
    <main className="mx-auto max-w-[480px] px-5 pb-[calc(2.5rem+var(--sab))] pt-[calc(2.5rem+var(--sat))]">
      <h1 className="h1 mb-3">Расскажите о себе</h1>
      <p className="mb-7 text-muted">По этим данным считаем норму калорий. Изменить их можно в профиле.</p>
      <ProfileForm submit="Продолжить" />
      <form action={signOut} className="mt-4"><button className="btn w-full !bg-transparent">Выйти из аккаунта</button></form>
    </main>
  );
}
