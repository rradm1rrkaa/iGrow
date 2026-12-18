import { Plate } from "@/components/plate";
import { Quote } from "@/components/quote";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-[560px] flex-col">
      <header className="auth-hero">
        <Plate className="auth-plate" />
        <p className="num relative text-[5.5rem] leading-none">iGrow</p>
        <Quote className="num relative mt-4 max-w-[20ch] text-[1.6rem] leading-tight" />
      </header>
      <div className="auth-form relative px-6 pb-[calc(2rem+var(--sab))] pt-7">{children}</div>
    </main>
  );
}
