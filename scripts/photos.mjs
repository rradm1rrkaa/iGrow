// Сжимает нужные фото из клона github.com/yuhonas/free-exercise-db.
// Запуск: npx tsx scripts/photos.mjs <путь к клону>
import { existsSync } from "node:fs";
import sharp from "sharp";
import { EXERCISES } from "../src/data/exercises.ts";

const src = process.argv[2];
let n = 0;
for (const e of EXERCISES) {
  if (!e.photo) continue;
  for (const i of [0, 1]) {
    const file = `${src}/exercises/${e.photo}/${i}.jpg`;
    if (!existsSync(file)) { console.error("Нет фото:", e.id, file); continue; }
    await sharp(file).resize({ width: 800 }).webp({ quality: 74 }).toFile(`public/exercises/img/${e.id}-${i}.webp`);
    n++;
  }
}
console.log("Готово:", n);
