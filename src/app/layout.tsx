import type { Metadata, Viewport } from "next";
import { Golos_Text, Sofia_Sans_Extra_Condensed } from "next/font/google";
import { cookies } from "next/headers";
import { getTheme, themeCookie } from "@/lib/themes";
import { DesktopStage, stageScript } from "@/components/desktop-stage";
import { Festive } from "@/components/festive";
import { Pwa } from "@/components/pwa";
import "./globals.css";

const body = Golos_Text({ variable: "--font-body", subsets: ["latin", "cyrillic"] });
const num = Sofia_Sans_Extra_Condensed({ variable: "--font-num", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: { default: "iGrow", template: "%s | iGrow" },
  description: "Фитнес-портал и дневник тренировок. No pain — no gain.",
  applicationName: "iGrow",
  appleWebApp: { capable: true, title: "iGrow", statusBarStyle: "default" },
};

const currentTheme = async () => getTheme((await cookies()).get(themeCookie())?.value);

export async function generateViewport(): Promise<Viewport> {
  return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: (await currentTheme()).bg };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await currentTheme();
  const snow = (await cookies()).get("snow")?.value === "off" ? "off" : "on";
  return (
    <html lang="ru" data-snow={snow} data-theme={theme.id} suppressHydrationWarning className={`${body.variable} ${num.variable} antialiased`}>
      <body className="min-h-dvh">
        <script dangerouslySetInnerHTML={{ __html: stageScript }} />
        <Festive />
        <DesktopStage>{children}</DesktopStage>
        <Pwa />
      </body>
    </html>
  );
}
