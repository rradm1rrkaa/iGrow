import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/auth/sign-in", publicRoutes: ["/privacy", "/terms"] });

export const config = {
  matcher: ["/((?!_next/static|_next/image|exercises/img|manifest.webmanifest|sw.js|offline.html|.*\\.(?:png|svg|ico|webp)$).*)"],
};
