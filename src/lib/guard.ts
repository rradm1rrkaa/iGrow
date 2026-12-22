import "server-only";
import { and, count, eq, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";
import { db } from "@/db";

export const isUuid = (id: unknown): id is string => z.uuid().safeParse(id).success;

/** Потолок записей на человека: обычной жизни не мешает, а завалить базу скриптом не даёт. */
export async function isFull(table: PgTable & { userId: PgColumn }, userId: string, max: number, extra?: SQL) {
  const [r] = await db.select({ n: count() }).from(table).where(and(eq(table.userId, userId), extra));
  return r.n >= max;
}
