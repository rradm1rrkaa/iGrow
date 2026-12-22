import { Crown, Dumbbell, Flame, Snowflake, Sparkles, Trophy, UserRound } from "lucide-react";

const ICONS: Record<string, typeof Crown> = {
  "icon-dumbbell": Dumbbell, "icon-flame": Flame, "icon-snowflake": Snowflake, "icon-trophy": Trophy, "icon-crown": Crown,
  "effect-snow": Snowflake, "effect-gold": Sparkles,
};
export function ProfileIcon({ id }: { id?: string }) {
  const Icon = ICONS[id ?? ""] ?? UserRound;
  return <Icon size={22} className={id ? "text-accent-ink" : undefined} aria-hidden />;
}
