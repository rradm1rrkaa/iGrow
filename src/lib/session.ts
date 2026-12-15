import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { auth } from "./auth/server";
import { todayIn } from "./dates";

/** Единственный источник user_id во всём приложении: подписанная сессия. */
export const requireUser = cache(async () => {
  await connection(); // страницы с сессией всегда динамические
  const { data } = await auth.getSession();
  if (!data?.user) redirect("/auth/sign-in");
  return { id: data.user.id, email: data.user.email };
});

export const getProfile = cache(async () => {
  const user = await requireUser();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, user.id));
  return profile ?? null;
});

export const requireProfile = cache(async () => {
  const profile = await getProfile();
  if (!profile) redirect("/onboarding");
  return { ...profile, today: todayIn(profile.timezone) };
});
export type Profile = Awaited<ReturnType<typeof requireProfile>>;
