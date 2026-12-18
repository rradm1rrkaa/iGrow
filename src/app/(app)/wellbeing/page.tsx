import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { endPhase } from "@/actions/wellbeing";
import { ActionButton } from "@/components/action-button";
import { AdviceButton } from "@/components/advice-button";
import { aiEnabled } from "@/lib/ai";
import { WellbeingForm } from "@/components/wellbeing-form";
import { db } from "@/db";
import { wellbeingLogs } from "@/db/schema";
import { fmtDate } from "@/lib/dates";
import { MUSCLES } from "@/lib/muscles";
import { PHASES, phaseOn } from "@/lib/plan";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Самочувствие" };
const LABEL = { soreness: "Крепатура", hangover: "Отходняк", sick: "Болезнь", overtrained: "Перетрен", better: "Стало лучше" };

export default async function Page() {
  const p = await requireProfile();
  const logs = await db.select().from(wellbeingLogs).where(eq(wellbeingLogs.userId, p.userId)).orderBy(desc(wellbeingLogs.createdAt)).limit(20);
  const phase = phaseOn(p, p.today);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="h1">Как самочувствие?</h1>
        {p.frozenSince && <p className="mt-2">Программа на паузе с {fmtDate(p.frozenSince)}.</p>}
      </header>
      {!p.frozenSince && phase !== "normal" && (
        <section className="card">
          <p><b>{PHASES[phase].label}.</b> {PHASES[phase].about}</p>
          <ActionButton className="btn mt-4 w-full" action={endPhase} confirm={{ title: "Вернуться к обычному плану?", text: "Веса и подходы сразу станут полными. Делайте это, только если чувствуете себя хорошо.", yes: "Вернуться" }}>Вернуться к обычному плану</ActionButton>
        </section>
      )}
      <WellbeingForm frozen={!!p.frozenSince} />
      <aside className="rounded-3xl border border-line p-5 text-sm"><b>Это не медицинская консультация.</b> При температуре, боли в груди, обмороке, острой боли или симптомах дольше нескольких дней обратитесь к врачу и не начинайте тренировку.</aside>
      {logs.length > 0 && (
        <section>
          <h2 className="h2 mb-3">Записи</h2>
          <ul className="divide-y divide-line">
            {logs.map((l, n) => (
              <li key={l.id} className="py-3">
                <p className="flex justify-between gap-3"><b>{LABEL[l.state]}{l.muscle && `: ${MUSCLES[l.muscle].toLowerCase()}`}{l.state !== "better" && `, сила ${l.severity}`}</b><span className="flex-none text-muted">{fmtDate(l.date)}</span></p>
                {l.comment && <p className="mt-1">{l.comment}</p>}
                <p className="mt-1 text-sm text-muted">{l.verdict}</p>
                {l.state !== "better" && (l.advice || (n === 0 && aiEnabled())) && <AdviceButton logId={l.id} advice={l.advice} auto={n === 0} />}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
