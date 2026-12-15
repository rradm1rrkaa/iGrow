import type { Metadata } from "next";
import { cookies } from "next/headers";
import { signOut } from "@/actions/auth";
import { ProfileForm } from "@/components/profile-form";
import { ThemePicker } from "@/components/theme-picker";
import { requireProfile, requireUser } from "@/lib/session";
import { getTheme } from "@/lib/themes";

export const metadata: Metadata = { title: "Профиль" };
const str = (n: number) => String(n).replace(".", ",");

export default async function Page() {
  const p = await requireProfile();
  const user = await requireUser();
  const jar = await cookies();
  return (
    <div className="space-y-8">
      <header>
        <h1 className="h1">Профиль</h1>
        <p className="mt-1 break-all text-muted">{user.email}</p>
      </header>
      <section>
        <h2 className="h2 mb-3">Тема</h2>
        <ThemePicker current={getTheme(jar.get("theme")?.value).id} />
      </section>
      <section>
        <h2 className="h2 mb-3">Мои данные</h2>
        <ProfileForm submit="Сохранить" initial={{ name: p.name, sex: p.sex, age: str(p.age), height: str(p.heightCm), weight: str(p.weightKg), activity: p.activity, goal: p.goal }} />
      </section>
      <form action={signOut}><button className="btn btn-danger w-full">Выйти из аккаунта</button></form>
    </div>
  );
}
