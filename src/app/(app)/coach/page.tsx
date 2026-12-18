import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { CoachChat } from "@/components/coach-chat";
import { db } from "@/db";
import { coachMessages } from "@/db/schema";
import { aiEnabled } from "@/lib/ai";
import { COACH_LIMIT, usedToday } from "@/lib/coach";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "ИИ-тренер" };

export default async function Page() {
  const p = await requireProfile();
  const [msgs, used] = await Promise.all([
    db.select({ id: coachMessages.id, role: coachMessages.role, content: coachMessages.content }).from(coachMessages)
      .where(eq(coachMessages.userId, p.userId)).orderBy(desc(coachMessages.createdAt)).limit(60),
    usedToday(p.userId),
  ]);
  return (
    <div className="space-y-5">
      <header>
        <h1 className="h1">ИИ-тренер</h1>
        <p className="mt-2 text-muted">Знает ваш стаж, программу, веса и самочувствие. Подскажет с добавками, питанием и поможет поменять программу.</p>
      </header>
      <CoachChat initial={msgs.reverse()} enabled={aiEnabled()} left={COACH_LIMIT - used} />
      <aside className="rounded-3xl border border-line p-5 text-sm">
        <b>Ответы пишет ИИ, он может ошибаться.</b> Это не медицинская консультация. Для ответа сервису Groq передаются ваши
        возраст, рост, вес, цель, программа, результаты и отметки самочувствия. Имя и email не передаются.
      </aside>
    </div>
  );
}
