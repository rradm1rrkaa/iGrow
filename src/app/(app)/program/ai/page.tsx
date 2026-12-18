import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { ProgramGenerator } from "@/components/program-generator";
import { aiEnabled } from "@/lib/ai";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Программа с ИИ" };

export default async function Page() {
  await requireProfile();
  return (
    <div className="space-y-6">
      <header>
        <BackLink href="/program">Программа</BackLink>
        <h1 className="h1">Программа с ИИ</h1>
        <p className="mt-2 text-muted">ИИ-тренер подберёт упражнения под ваш стаж и цель. Веса по упражнениям, которые вы уже делали, приложение рассчитает по вашим результатам.</p>
      </header>
      <ProgramGenerator enabled={aiEnabled()} />
    </div>
  );
}
