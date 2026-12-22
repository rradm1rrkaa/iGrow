"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { profiles, wellbeingLogs } from "@/db/schema";
import { addDays, diffDays, fmtDate } from "@/lib/dates";
import { count } from "@/lib/format";
import { isFull } from "@/lib/guard";
import { MUSCLES } from "@/lib/muscles";
import { phaseOn } from "@/lib/plan";
import { requireProfile } from "@/lib/session";

export type WellState = "soreness" | "hangover" | "sick" | "overtrained";
export type WellInput = { state: WellState; severity: number; muscle?: string; comment: string; redFlags: boolean };
const DOCTOR = "Тренировку не начинайте и обратитесь к врачу. При боли в груди, обмороке или сильном ухудшении звоните 103 или 112.";

export async function reportWellbeing(input: WellInput): Promise<{ error?: string; verdict?: string }> {
  const p = await requireProfile();
  const { state, severity } = input;
  const comment = String(input.comment ?? "").trim().slice(0, 500);
  if (![1, 2, 3].includes(severity)) return { error: "Выберите силу от 1 до 3" };
  if (!["soreness", "hangover", "sick", "overtrained"].includes(state)) return { error: "Выберите состояние" };
  const muscle = state === "soreness" ? input.muscle ?? "" : null;
  if (muscle !== null && !Object.hasOwn(MUSCLES, muscle)) return { error: "Выберите группу мышц" };

  if (await isFull(wellbeingLogs, p.userId, 20, eq(wellbeingLogs.date, p.today))) return { error: "На сегодня отметок достаточно. Возвращайтесь завтра." };

  let verdict: string;
  const patch: Partial<typeof profiles.$inferInsert> = {};
  if (input.redFlags) {
    verdict = `${DOCTOR} Программа на паузе, пока вы не отметите «Мне лучше».`;
    patch.frozenSince = p.frozenSince ?? p.today;
  } else if (state === "sick") {
    verdict = p.frozenSince ? "Программа уже на паузе. Отдыхайте, пейте воду и спите. Если не легчает несколько дней, обратитесь к врачу."
      : "Программа на паузе, пока не нажмёте «Мне лучше». Пропуски не считаются, навёрстывать их не нужно. Если симптомы держатся дольше нескольких дней, обратитесь к врачу.";
    patch.frozenSince = p.frozenSince ?? p.today;
  } else if (state === "hangover") {
    verdict = `${severity === 3 ? "Организм сильно устал." : "Телу нужно восстановиться."} Сегодня отдых: сон от 8 часов, обычная еда с белком и вода. Следующая тренировка остаётся по плану.`;
    patch.restOn = p.today;
  } else if (state === "overtrained") {
    verdict = `Разгрузочная неделя до ${fmtDate(addDays(p.today, 6))}: веса около 80%, подходов меньше, запас 4–5 повторов. Потом программа сама вернётся к обычным весам.`;
    patch.deloadFrom = p.today;
  } else {
    const name = MUSCLES[muscle!].toLowerCase();
    verdict = severity === 3
      ? `Крепатура сильная. Упражнения на группу «${name}» переносим: сегодня и завтра без неё, ${fmtDate(addDays(p.today, 2))} вернём пропущенное. Остальное по плану.`
      : `Это обычная крепатура, тренироваться можно. Сегодня и завтра на группу «${name}» на один подход меньше. Разомнитесь подольше.`;
  }
  await db.insert(wellbeingLogs).values({ userId: p.userId, date: p.today, state, severity, muscle, comment, verdict });
  if (Object.keys(patch).length) await db.update(profiles).set(patch).where(eq(profiles.userId, p.userId));
  revalidatePath("/", "layout");
  return { verdict };
}

export async function feelBetter(): Promise<{ verdict?: string }> {
  const p = await requireProfile();
  if (!p.frozenSince) return {};
  const pause = diffDays(p.frozenSince, p.today);
  const patch: Partial<typeof profiles.$inferInsert> = { frozenSince: null };
  let verdict: string;
  if (pause < 1) verdict = "Пауза снята, программа идёт по плану.";
  else if (pause <= 4) {
    verdict = `Пауза ${count(pause, "день", "дня", "дней")}. Первая тренировка будет облегчённой, дальше обычный план.`;
    if (!phaseOn(p, p.today).startsWith("rehab")) patch.lightNext = true;
  } else {
    verdict = `Пауза ${count(pause, "день", "дня", "дней")}. Возвращаемся плавно: первая неделя 50–60% весов и половина подходов, вторая 70–80%, дальше обычный план.`;
    patch.rehabFrom = p.today;
    patch.lightNext = false;
  }
  await db.batch([
    db.update(profiles).set(patch).where(eq(profiles.userId, p.userId)),
    db.insert(wellbeingLogs).values({ userId: p.userId, date: p.today, state: "better", severity: 1, verdict }),
  ]);
  revalidatePath("/", "layout");
  return { verdict };
}

/** Досрочно вернуться к обычному плану из разгрузки или восстановления. */
export async function endPhase() {
  const p = await requireProfile();
  await db.update(profiles).set({ deloadFrom: null, rehabFrom: null, lightNext: false }).where(eq(profiles.userId, p.userId));
  revalidatePath("/", "layout");
}
