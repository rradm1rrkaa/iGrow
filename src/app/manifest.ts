import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "iGrow: дневник тренировок", short_name: "iGrow", description: "Программы, тренировки с таймером, прогресс и калории",
    lang: "ru", start_url: "/", scope: "/", display: "standalone", orientation: "portrait", background_color: "#f5f4ee", theme_color: "#f5f4ee",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Тренировка", url: "/workout" }, { name: "Калории", url: "/calories" }],
  };
}
