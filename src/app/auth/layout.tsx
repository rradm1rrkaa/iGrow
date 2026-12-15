export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-between gap-8 px-5 pb-10 pt-10">
      <div>
        <p className="num text-[6.5rem] text-accent-ink">iGrow</p>
        <p className="h2 mt-2 text-muted">No pain — no gain</p>
      </div>
      <div>{children}</div>
    </main>
  );
}
