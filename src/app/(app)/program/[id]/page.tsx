import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { ProgramEditor } from "@/components/program-editor";
import { listExercises } from "@/lib/exercises";
import { getPrograms } from "@/lib/programs";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Конструктор программы" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await requireProfile();
  const { id } = await params;
  const program = (await getPrograms(userId)).find((p) => p.id === id);
  if (!program) notFound();
  return <><BackLink href="/program">Программа</BackLink><ProgramEditor program={program} exercises={await listExercises()} /></>;
}
