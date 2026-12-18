export const QUOTE = "Каждая тренировка, каждый подход, каждое повторение — и ты уже лучше себя вчерашнего.";

/** Цитата iGrow: на экране входа, на главной и рядом с телефоном на компьютере. */
export function Quote({ className }: { className?: string }) {
  return (
    <blockquote className={className}>
      <p>{QUOTE}</p>
    </blockquote>
  );
}
