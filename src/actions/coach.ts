"use server";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { EXERCISES } from "@/data/exercises";
import { db } from "@/db";
import { coachMessages, wellbeingLogs } from "@/db/schema";
import { aiJson, aiText, type AiMessage } from "@/lib/ai";
import { COACH_LIMIT, COACH_RULES, coachContext, takeAiCall } from "@/lib/coach";
import { WEEKDAYS } from "@/lib/dates";
import { isUuid } from "@/lib/guard";
import { LIMITS } from "@/lib/limits";
import { MUSCLES } from "@/lib/muscles";
import { requireProfile } from "@/lib/session";
import { roundTo, workingWeight } from "@/lib/weights";
import type { ProgramInput } from "./programs";

const MAX_TEXT = 500;

const history = (userId: string, limit: number) =>
  db.select({ role: coachMessages.role, content: coachMessages.content }).from(coachMessages)
    .where(eq(coachMessages.userId, userId)).orderBy(desc(coachMessages.createdAt)).limit(limit).then((r) => r.reverse());

export async function askCoach(text: string): Promise<{ error?: string; reply?: string }> {
  const p = await requireProfile();
  const question = String(text ?? "").trim().slice(0, MAX_TEXT);
  if (!question) return { error: "Напишите вопрос" };
  if (!(await takeAiCall(p.userId))) return { error: `На сегодня лимит: ${COACH_LIMIT} вопросов. Возвращайтесь завтра.` };
  const [ctx, past] = await Promise.all([coachContext(p), history(p.userId, 12)]);
  const r = await aiText([
    { role: "system", content: `${COACH_RULES}\n\nДанные о человеке (сегодня ${p.today}):\n${ctx.text}` },
    ...past.map((m) => ({ role: m.role, content: m.content }) satisfies AiMessage),
    { role: "user", content: question },
  ]);
  if (!r.ok) return { error: r.error };
  const reply = r.data.slice(0, 4000);
  await db.insert(coachMessages).values([
    { userId: p.userId, role: "user", content: question },
    { userId: p.userId, role: "assistant", content: reply, createdAt: new Date(Date.now() + 1) },
  ]);
  revalidatePath("/coach");
  return { reply };
}

export async function clearCoach() {
  const p = await requireProfile();
  await db.delete(coachMessages).where(eq(coachMessages.userId, p.userId));
  revalidatePath("/coach");
}

/** Совет ИИ к записи о самочувствии. Решение приложения (пауза, разгрузка) не меняется, ИИ его объясняет. */
export async function wellbeingAdvice(logId: string): Promise<{ error?: string; advice?: string }> {
  const p = await requireProfile();
  if (!isUuid(logId)) return { error: "Запись не найдена" };
  const [log] = await db.select().from(wellbeingLogs).where(and(eq(wellbeingLogs.id, logId), eq(wellbeingLogs.userId, p.userId)));
  if (!log) return { error: "Запись не найдена" };
  if (log.advice) return { advice: log.advice };
  if (!(await takeAiCall(p.userId))) return { error: `На сегодня лимит: ${COACH_LIMIT} вопросов. Возвращайтесь завтра.` };
  const ctx = await coachContext(p);
  const state = { soreness: "крепатура", hangover: "отходняк после вечеринки", sick: "болезнь", overtrained: "перетренированность", better: "стало лучше" }[log.state];
  const r = await aiText([
    { role: "system", content: `${COACH_RULES}\n\nДанные о человеке (сегодня ${p.today}):\n${ctx.text}` },
    { role: "user", content: `Отметка самочувствия: ${state}${log.muscle ? ` (${MUSCLES[log.muscle]})` : ""}, сила ${log.severity} из 3.${log.comment ? ` Комментарий: «${log.comment}».` : ""}
Приложение уже решило: «${log.verdict}». Не меняй это решение. Одним-двумя предложениями объясни, почему оно разумное, и дай 2–3 коротких практических совета на сегодня и завтра. Всего не больше 600 символов.` },
  ]);
  if (!r.ok) return { error: r.error };
  const advice = r.data.slice(0, 2000);
  await db.batch([
    db.update(wellbeingLogs).set({ advice }).where(and(eq(wellbeingLogs.id, logId), eq(wellbeingLogs.userId, p.userId))),
    db.insert(coachMessages).values([
      { userId: p.userId, role: "user", content: `Самочувствие: ${state}, сила ${log.severity}${log.comment ? `. ${log.comment}` : ""}` },
      { userId: p.userId, role: "assistant", content: advice, createdAt: new Date(Date.now() + 1) },
    ]),
  ]);
  revalidatePath("/wellbeing");
  return { advice };
}

// ——— Программа от ИИ ———

const CATALOG = EXERCISES.map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment, kind: e.kind ?? "weight", step: e.step ?? 2.5 }));
const PROGRAM_SCHEMA = {
  type: "object", additionalProperties: false, required: ["name", "comment", "days"],
  properties: {
    name: { type: "string" }, comment: { type: "string" },
    days: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["weekday", "name", "items"],
      properties: {
        weekday: { type: "integer" }, name: { type: "string" },
        items: { type: "array", items: {
          type: "object", additionalProperties: false, required: ["exerciseId", "sets", "repsMin", "repsMax", "rir", "restSec", "startWeight"],
          properties: {
            exerciseId: { type: "string" }, sets: { type: "integer" }, repsMin: { type: "integer" }, repsMax: { type: "integer" },
            rir: { type: "string" }, restSec: { type: "integer" }, startWeight: { type: "number" },
          },
        } },
      },
    } },
  },
};
type AiProgram = {
  name: string; comment: string;
  days: { weekday: number; name: string; items: { exerciseId: string; sets: number; repsMin: number; repsMax: number; rir: string; restSec: number; startWeight: number }[] }[];
};
export type GeneratedProgram = ProgramInput & { comment: string; names: Record<string, string>; fromHistory: string[] };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(n) || lo)));

export async function generateProgram(input: { weekdays: number[]; wishes: string }): Promise<{ error?: string; program?: GeneratedProgram }> {
  const p = await requireProfile();
  const weekdays = [...new Set((input.weekdays ?? []).map(Number))].filter((d) => d >= 1 && d <= 7).sort();
  if (weekdays.length < 2 || weekdays.length > 6) return { error: "Выберите от 2 до 6 дней" };
  const wishes = String(input.wishes ?? "").trim().slice(0, MAX_TEXT);
  if (!(await takeAiCall(p.userId))) return { error: `На сегодня лимит: ${COACH_LIMIT} вопросов. Возвращайтесь завтра.` };
  const [ctx, past] = await Promise.all([coachContext(p), history(p.userId, 10)]);

  const r = await aiJson<AiProgram>([
    { role: "system", content: `Ты опытный тренер по силовым тренировкам. Составь недельную программу для человека ниже.
Правила:
- Дни недели строго такие: ${weekdays.map((d) => `${d} (${WEEKDAYS[d - 1]})`).join(", ")}. weekday — число 1–7.
- Используй только упражнения из каталога, exerciseId — точно из него. 4–7 упражнений в день, сначала базовые, потом изолирующие.
- Каждая крупная группа мышц 2 раза в неделю, если позволяет число дней. Учитывай стаж: новичку меньше подходов и упражнений.
- sets 2–5; для упражнений с весом и без веса repsMin–repsMax от 5 до 20, для kind "time" это секунды 15–90. rir — запас повторов строкой: "1", "2" или "3". restSec 60–180.
- startWeight — стартовый вес в кг для kind "weight", осторожный, с запасом; для остальных 0. Если по упражнению есть оценка максимума, всё равно укажи число, приложение пересчитает его само. Новичку (меньше 8 тренировок) ориентиры от веса тела: присед 0,5, жим лёжа 0,4, тяги и жимы в тренажёрах 0,4, гантель на руку 0,1–0,15, изоляция на блоке 0,15–0,2.
- name — название программы до 40 символов, названия дней до 40 символов и по сути тренировки (например «Грудь и спина»), а не день недели. comment — 2–3 предложения, почему программа такая.
- Учитывай пожелания человека и разговор с тренером ниже.
Каталог в формате [id, название, мышца, оборудование, kind]: ${JSON.stringify(CATALOG.map((e) => [e.id, e.name, e.muscle, e.equipment, e.kind]))}` },
    { role: "user", content: `Данные о человеке:\n${ctx.text}\n\nРазговор с тренером:\n${past.map((m) => `${m.role === "user" ? "Человек" : "Тренер"}: ${m.content}`).join("\n") || "нет"}\n\nПожелания: ${wishes || "нет"}` },
  ], "program", PROGRAM_SCHEMA);
  if (!r.ok) return { error: r.error };

  const byId = new Map(CATALOG.map((e) => [e.id, e]));
  const fromHistory: string[] = [];
  const days = r.data.days
    .filter((d, i, all) => weekdays.includes(d.weekday) && all.findIndex((x) => x.weekday === d.weekday) === i)
    .map((d) => ({
      weekday: d.weekday, name: d.name.trim().slice(0, LIMITS.name) || WEEKDAYS[d.weekday - 1],
      items: d.items.filter((i) => byId.has(i.exerciseId)).slice(0, 8).map((i) => {
        const e = byId.get(i.exerciseId)!;
        const timed = e.kind === "time";
        const repsMin = timed ? clamp(i.repsMin, 10, 120) : clamp(i.repsMin, 3, LIMITS.planReps);
        const repsMax = Math.max(repsMin, timed ? clamp(i.repsMax, 10, 120) : clamp(i.repsMax, 3, LIMITS.planReps));
        const rir = ["0", "1", "2", "3", "4"].includes(i.rir.trim()) ? i.rir.trim() : "2";
        let weight: number | null = null;
        if (e.kind === "weight") {
          const max = ctx.maxes.get(e.id)?.kg;
          if (max) { weight = workingWeight(max, repsMin, rir, e.step); fromHistory.push(e.id); }
          else if (i.startWeight > 0) weight = roundTo(Math.min(i.startWeight, p.weightKg * (ctx.workouts < 8 ? 0.8 : 1.5), LIMITS.weight), e.step);
        }
        return { exerciseId: e.id, sets: clamp(i.sets, 1, 6), repsMin, repsMax, rir, restSec: clamp(i.restSec, 30, 300), weight };
      }),
    }))
    .filter((d) => d.items.length);
  if (!days.length) return { error: "ИИ-тренер не смог собрать программу. Попробуйте ещё раз или уточните пожелания." };

  const name = r.data.name.trim().slice(0, LIMITS.name) || "Программа от ИИ";
  const comment = r.data.comment.trim().slice(0, 600);
  await db.insert(coachMessages).values([
    { userId: p.userId, role: "user", content: `Собери мне программу: ${weekdays.map((d) => WEEKDAYS[d - 1].toLowerCase()).join(", ")}.${wishes ? ` ${wishes}` : ""}` },
    { userId: p.userId, role: "assistant", content: `Собрал программу «${name}». ${comment}`, createdAt: new Date(Date.now() + 1) },
  ]);
  return { program: { name, days, comment, names: Object.fromEntries(CATALOG.map((e) => [e.id, e.name])), fromHistory: [...new Set(fromHistory)] } };
}

