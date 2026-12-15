export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-[560px] flex-col">
      <div className="auth-photo" aria-hidden><span /></div>
      <div className="relative flex min-h-[40dvh] flex-1 flex-col justify-end px-6 pt-[calc(6rem+var(--sat))]">
        <p className="brand num text-[6.5rem]">iGrow</p>
        <p className="h2 mt-2">No pain — no gain</p>
      </div>
      <div className="auth-form relative px-6 pb-[calc(2rem+var(--sab))] pt-7">{children}</div>
    </main>
  );
}
