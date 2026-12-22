import { cookies } from "next/headers";
import { Shell } from "@/components/nav";
import { getBalance } from "@/lib/coins";
import { requireProfile } from "@/lib/session";
import { getTheme, themeCookie } from "@/lib/themes";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const p = await requireProfile();
  const coins = await getBalance(p.userId);
  return <Shell coins={coins} equipped={p.equipped} theme={getTheme((await cookies()).get(themeCookie())?.value).id}>{children}</Shell>;
}
