import { BackLink } from "@/components/back-link";

/** Юридические страницы: открываются и без входа, ссылки на них есть на регистрации и в профиле. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="legal mx-auto max-w-[640px] px-6 pb-[calc(3rem+var(--sab))] pt-[calc(1.5rem+var(--sat))]">
      <BackLink href="/">На главную</BackLink>
      <p className="brand num text-5xl">iGrow</p>
      {children}
    </main>
  );
}
