import { cookies } from "next/headers";
import { Shell } from "@/components/nav";
import { requireProfile } from "@/lib/session";
import { getTheme } from "@/lib/themes";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireProfile();
  return <Shell theme={getTheme((await cookies()).get("theme")?.value).id}>{children}</Shell>;
}
