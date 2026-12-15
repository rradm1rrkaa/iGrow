export default function Loading() {
  return (
    <div role="status" aria-label="Загружаем" className="animate-pulse space-y-4">
      <div className="h-10 w-2/3 rounded-2xl bg-surface" /><div className="h-56 rounded-3xl bg-surface" /><div className="h-14 rounded-2xl bg-surface" /><div className="h-32 rounded-3xl bg-surface" />
    </div>
  );
}
