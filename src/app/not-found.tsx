import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[480px] px-5 pt-16">
      <h1 className="h1">Здесь ничего нет</h1>
      <p className="my-5 text-muted">Страница удалена, или в ссылке ошибка.</p>
      <Link href="/" className="btn btn-main w-full">На главную</Link>
    </main>
  );
}
