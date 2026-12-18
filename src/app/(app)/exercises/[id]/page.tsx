import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExercisePhoto } from "@/components/exercise-photo";
import { getExercise, listExercises } from "@/lib/exercises";
import { MUSCLES } from "@/lib/muscles";
import { requireUser } from "@/lib/session";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getExercise((await params).id))?.name };
}

export default async function Page({ params }: Props) {
  await requireUser();
  const e = await getExercise((await params).id);
  if (!e) notFound();
  const similar = (await listExercises()).filter((x) => x.muscle === e.muscle && x.id !== e.id).slice(0, 4);
  const facts = [["Основные мышцы", e.primary], ["Помогают", e.secondary], ["Оборудование", e.equipment]];
  return (
    <article className="space-y-7">
      <div>
        <Link href="/exercises" className="btn btn-sm mb-3 !bg-transparent !pl-0 text-muted"><ChevronLeft size={20} aria-hidden />Все упражнения</Link>
        <h1 className="h1">{e.name}</h1>
      </div>
      <figure>
        <ExercisePhoto photo={e.photos[0]} motion={e.photos[1]} name={e.name} className="aspect-[3/2] w-full rounded-3xl" />
        {e.photos.length > 1 && <figcaption className="mt-2 text-sm text-muted">Начало и конец движения сменяют друг друга</figcaption>}
      </figure>
      <dl className="divide-y divide-line">
        {facts.map(([k, v]) => <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-3"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
      <section>
        <h2 className="h2 mb-4">Техника</h2>
        <ol className="space-y-4">
          {e.steps.map((s, i) => <li key={s} className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline"><span className="num text-2xl text-accent-ink">{i + 1}</span><span>{s}</span></li>)}
        </ol>
      </section>
      {e.mistakes.length > 0 && <section className="card">
        <h2 className="h2 mb-3">Частые ошибки</h2>
        <ul className="list-disc space-y-2 pl-5 marker:text-down">{e.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
      </section>}
      <Link href={`/progress/${e.id}`} className="btn w-full">Моя история упражнения</Link>
      {similar.length > 0 && (
        <section>
          <h2 className="h2 mb-3">Чем заменить</h2>
          <ul className="space-y-3">
            {similar.map((s) => (
              <li key={s.id}>
                <Link href={`/exercises/${s.id}`} className="flex items-center gap-4 rounded-3xl bg-surface p-2.5 pr-4">
                  <ExercisePhoto photo={s.photos[0]} name={s.name} className="aspect-[4/3] w-24 flex-none rounded-2xl" />
                  <span><span className="block font-bold">{s.name}</span><span className="text-sm text-muted">{MUSCLES[s.muscle]}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
