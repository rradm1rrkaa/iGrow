/* eslint-disable @next/next/no-img-element -- фото уже сжаты в webp нужного размера */
export function ExercisePhoto({ photo, name, className = "" }: { photo?: string; name: string; className?: string }) {
  if (photo) return <img src={photo} alt={name} width={800} height={533} loading="lazy" className={`bg-raised object-cover ${className}`} />;
  return (
    <div role="img" aria-label={`${name}: фото нет`} className={`grid place-items-center bg-raised text-muted ${className}`}>
      <svg viewBox="0 0 64 32" className="w-2/5 max-w-32" fill="currentColor" aria-hidden>
        <rect x="14" y="14" width="36" height="4" rx="2" /><rect x="9" y="4" width="6" height="24" rx="2" /><rect x="49" y="4" width="6" height="24" rx="2" />
        <rect x="3" y="9" width="5" height="14" rx="2" /><rect x="56" y="9" width="5" height="14" rx="2" />
      </svg>
    </div>
  );
}
