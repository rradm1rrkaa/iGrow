import { Shell } from "@/components/nav";
import { requireProfile } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireProfile();
  return <Shell>{children}</Shell>;
}
