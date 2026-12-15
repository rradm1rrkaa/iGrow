import { requireProfile } from "@/lib/session";

export default async function Page() {
  const p = await requireProfile();
  return <h1 className="h1">Привет, {p.name}</h1>;
}
