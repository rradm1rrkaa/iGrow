/** Блин от штанги: векторный знак iGrow вместо фотографии. Цвет берёт из currentColor. */
export function Plate({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden fill="none" stroke="currentColor">
      <circle cx="100" cy="100" r="94" strokeWidth="10" />
      <circle cx="100" cy="100" r="78" strokeWidth="2" />
      <circle cx="100" cy="100" r="62" strokeWidth="2" strokeDasharray="3 7" />
      <circle cx="100" cy="100" r="40" strokeWidth="2" />
      <circle cx="100" cy="100" r="16" fill="currentColor" stroke="none" />
      <path d="M100 6v20M100 174v20M6 100h20M174 100h20" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
