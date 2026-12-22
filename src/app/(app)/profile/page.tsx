import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import Link from "next/link";
import { deleteAccount, signOut } from "@/actions/auth";
import { activateProgram } from "@/actions/programs";
import { ActionButton } from "@/components/action-button";
import { GoogleLink } from "@/components/google-link";
import { ProfileForm } from "@/components/profile-form";
import { Spotlight } from "@/components/spotlight";
import { SnowToggle, ThemePicker } from "@/components/theme";
import { itemOf } from "@/data/shop";
import { db } from "@/db";
import { authAccount, authUser } from "@/db/auth-schema";
import { getPrograms } from "@/lib/programs";
import { requireProfile, requireUser } from "@/lib/session";
import { getTheme, themeCookie } from "@/lib/themes";

export const metadata: Metadata = { title: "Профиль" };
const str = (n: number) => String(n).replace(".", ",");

export default async function Page({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const { google } = await searchParams;
  const p = await requireProfile();
  const user = await requireUser();
  const title = itemOf(p.equipped.title);
  const jar = await cookies();
  const [plans, [account], links] = await Promise.all([
    getPrograms(p.userId),
    db.select({ verified: authUser.emailVerified }).from(authUser).where(eq(authUser.id, user.id)),
    db.select({ id: authAccount.id }).from(authAccount).where(and(eq(authAccount.userId, user.id), eq(authAccount.providerId, "google"))),
  ]);
  return (
    <div className="space-y-8">
      <header>
        <h1 className="h1">Профиль</h1>
        {title && <p className="mt-1 font-bold text-accent-ink">{title.name}</p>}
        <p className="mt-1 break-all text-muted">{user.email}</p>
        <Link href="/shop" className="btn mt-4 w-full">Гирьки: задания и магазин</Link>
      </header>
      <section>
        <h2 className="h2 mb-3">Тема</h2>
        <ThemePicker current={getTheme(jar.get(themeCookie())?.value).id} />
        <SnowToggle initial={jar.get("snow")?.value !== "off"} />
      </section>
      <section>
        <h2 className="h2 mb-3">Мои планы</h2>
        {plans.length > 0 && (
          <ul className="card mb-3 divide-y divide-line !py-2">
            {plans.map((x) => (
              <li key={x.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                <Link href={`/program/${x.id}`} className="font-bold underline decoration-line underline-offset-4">{x.name}</Link>
                {x.active ? <span className="flex-none text-accent-ink">Активный</span> : <ActionButton className="btn btn-sm flex-none" action={activateProgram.bind(null, x.id)}>Сделать активным</ActionButton>}
              </li>
            ))}
          </ul>
        )}
        <Link href="/program" className="btn w-full">{plans.length ? "Все программы и шаблоны" : "Выбрать программу"}</Link>
      </section>
      <Spotlight id="data">
        <h2 className="h2 mb-3">Мои данные</h2>
        <ProfileForm submit="Сохранить" initial={{ name: p.name, sex: p.sex, age: str(p.age), height: str(p.heightCm), weight: str(p.weightKg), activity: p.activity, goal: p.goal }} />
      </Spotlight>
      <section>
        <h2 className="h2 mb-3">Вход в аккаунт</h2>
        <GoogleLink email={user.email} linked={links.length > 0} verified={account?.verified ?? false} failed={google === "failed"} />
      </section>
      <form action={signOut}><button className="btn btn-danger w-full">Выйти из аккаунта</button></form>
      <ActionButton action={deleteAccount} className="btn w-full text-danger" confirm={{ title: "Удалить аккаунт?", text: "Тренировки, программы, питание, самочувствие и переписка с ИИ-тренером удалятся навсегда. Отменить это нельзя.", yes: "Удалить навсегда" }}>Удалить аккаунт</ActionButton>
      <p className="flex flex-wrap justify-center gap-x-5 text-sm"><Link className="link py-2" href="/privacy">Политика конфиденциальности</Link><Link className="link py-2" href="/terms">Пользовательское соглашение</Link></p>
    </div>
  );
}
