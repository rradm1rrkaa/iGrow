import Link from "next/link";
import { Quote } from "@/components/quote";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-screen relative mx-auto flex min-h-dvh max-w-[560px] flex-col overflow-hidden">
      <div className="aurora" aria-hidden><i /><i /><i /></div>
      <header className="relative mt-auto px-6 pt-[calc(3.5rem+var(--sat))] text-center">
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
