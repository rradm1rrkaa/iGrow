import type { Change } from "@/lib/progress";

const tone: Record<Change["kind"], string> = { up: "text-up", reps: "text-up", down: "text-down", same: "text-muted", easy: "text-muted", first: "text-muted" };
export const ChangeBadge = ({ change }: { change: Change }) => <span className={`flex-none font-bold ${tone[change.kind]}`}>{change.text}</span>;
