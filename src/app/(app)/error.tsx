"use client";
export default function ErrorPage() {
  return (
    <div className="pt-6">
      <h1 className="h1">Страница не открылась</h1>
      <p className="my-5 text-muted">Скорее всего, пропала связь. Записанные подходы сохранены на телефоне.</p>
      <button type="button" className="btn btn-main w-full" onClick={() => location.reload()}>Попробовать ещё раз</button>
    </div>
  );
}
