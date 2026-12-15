import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export const BackLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="btn btn-sm mb-3 !bg-transparent !pl-0 text-muted"><ChevronLeft size={20} aria-hidden />{children}</Link>
);
