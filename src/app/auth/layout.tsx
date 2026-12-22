import { cookies } from "next/headers";
import Link from "next/link";
import { Quote } from "@/components/quote";
import { ThemeDots } from "@/components/theme";
import { getTheme, themeCookie } from "@/lib/themes";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const theme = getTheme((await cookies()).get(themeCookie())?.value).id;
  return (
    <main className="auth-screen relative mx-auto flex min-h-dvh max-w-[560px] flex-col overflow-hidden">
      <div className="aurora" aria-hidden><i /><i /><i /></div>
      <div className="relative flex justify-center px-4 pt-[calc(2.25rem+var(--sat))]"><ThemeDots current={theme} /></div>
      <header className="relative mt-auto px-6 pt-8 text-center">
        <p className="num text-[5.5rem] leading-none">iGrow</p>
        <Quote className="mx-auto mt-3 max-w-[30ch] font-semibold" />
      </header>
      <div className="auth-form relative px-6 pb-[calc(1.25rem+var(--sab))] pt-8">
        {children}
        <p className="mt-5 flex flex-wrap justify-center gap-x-4 text-[.8125rem] text-muted"><Link className="py-2 underline underline-offset-4" href="/privacy">Политика конфиденциальности</Link><Link className="py-2 underline underline-offset-4" href="/terms">Соглашение</Link></p>
      </div>
    </main>
  );
}
