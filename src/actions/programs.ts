"use server";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { TEMPLATES } from "@/data/templates";
import { db } from "@/db";
import { exercises, programDays, programExercises, programs } from "@/db/schema";
import { requireProfile, requireUser } from "@/lib/session";

const Item = z.object({
  exerciseId: z.string().max(60), sets: z.number().int().min(1).max(12),
  repsMin: z.number().int().min(1).max(600), repsMax: z.number().int().min(1).max(600),
  weight: z.number().min(0).max(600).nullable(), rir: z.string().trim().max(8), restSec: z.number().int().min(15).max(900),
}).refine((i) => i.repsMin <= i.repsMax, "Повторы «от» должны быть не больше «до»");
const Input = z.object({
  name: z.string().trim().min(1, "Назовите программу").max(60),
  days: z.array(z.object({
    weekday: z.number().int().min(1).max(7), name: z.string().trim().min(1, "Назовите каждый день").max(60), items: z.array(Item).max(25),
  })).max(7).refine((d) => new Set(d.map((x) => x.weekday)).size === d.length, "Два дня назначены на один день недели"),
});
export type ProgramInput = z.input<typeof Input>;

const own = (id: string, userId: string) => and(eq(programs.id, id), eq(programs.userId, userId));

function dayRows(programId: string, days: ProgramInput["days"]) {
  const rows = days.map((d) => ({ id: randomUUID(), programId, weekday: d.weekday, name: d.name }));
  const items = days.flatMap((d, n) => d.items.map((i, position) => ({ ...i, dayId: rows[n].id, position })));
  return { rows, items };
}

async function create(userId: string, name: string, days: ProgramInput["days"]) {
  const id = randomUUID();
  const { rows, items } = dayRows(id, days);
  await db.batch([
    db.update(programs).set({ active: false }).where(eq(programs.userId, userId)),
    db.insert(programs).values({ id, userId, name, active: true }),
    ...(rows.length ? [db.insert(programDays).values(rows)] : []),
    ...(items.length ? [db.insert(programExercises).values(items)] : []),
  ]);
  revalidatePath("/", "layout");
  return id;
}

export async function createFromTemplate(templateId: string) {
  const { userId } = await requireProfile();
  const t = TEMPLATES.find((x) => x.id === templateId);
  if (!t) return;
  await create(userId, t.name, t.days.map((d) => ({
    ...d, items: d.items.map(([exerciseId, sets, repsMin, repsMax, rir = "2", restSec = 120]) => ({ exerciseId, sets, repsMin, repsMax, rir, restSec, weight: null })),
  })));
  redirect("/program");
}

export async function createEmpty() {
  const { userId } = await requireProfile();
  redirect(`/program/${await create(userId, "Моя программа", [])}`);
}

export async function saveProgram(id: string, input: ProgramInput): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Программа не найдена" };
  const parsed = Input.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.code === "custom" || /[а-я]/i.test(issue.message) ? issue.message : "Проверьте числа: что-то выходит за разумные пределы" };
  }
  const [mine] = await db.select({ id: programs.id }).from(programs).where(own(id, user.id));
  if (!mine) return { error: "Программа не найдена" };
  const ids = [...new Set(parsed.data.days.flatMap((d) => d.items.map((i) => i.exerciseId)))];
  if (ids.length) {
    const found = await db.select({ n: sql<number>`count(*)::int` }).from(exercises).where(inArray(exercises.id, ids));
    if (found[0].n !== ids.length) return { error: "Одного из упражнений нет в базе" };
  }
  const { rows, items } = dayRows(id, parsed.data.days);
  await db.batch([
    db.update(programs).set({ name: parsed.data.name }).where(own(id, user.id)),
    db.delete(programDays).where(eq(programDays.programId, id)),
    ...(rows.length ? [db.insert(programDays).values(rows)] : []),
    ...(items.length ? [db.insert(programExercises).values(items)] : []),
  ]);
  revalidatePath("/", "layout");
  return {};
}

export async function activateProgram(id: string) {
  const user = await requireUser();
  const [mine] = await db.select({ id: programs.id }).from(programs).where(own(id, user.id));
  if (!mine) return;
  await db.update(programs).set({ active: sql`${programs.id} = ${id}` }).where(eq(programs.userId, user.id));
  revalidatePath("/", "layout");
}

export async function deleteProgram(id: string) {
  const user = await requireUser();
  await db.delete(programs).where(own(id, user.id));
  revalidatePath("/", "layout");
  redirect("/program");
}
