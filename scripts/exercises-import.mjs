// Импорт всей базы github.com/yuhonas/free-exercise-db (Unlicense, общественное достояние).
// 1) Картинки:  node scripts/exercises-import.mjs images <путь к клону>
// 2) Перевод:   node --env-file=.env.local scripts/exercises-import.mjs translate <путь к клону>
// 3) Названия: node scripts/exercises-import.mjs names — применяет ручные правки из scripts/exercise-names.json.
// Перевод делает Groq (бесплатный тариф), пишет src/data/exercises-extra.json и продолжает с места остановки.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { EXERCISES } from "../src/data/exercises.ts";

const [mode, src] = process.argv.slice(2);
if (!src && mode !== "names") throw new Error("Укажите путь к клону free-exercise-db");
const OUT = "src/data/exercises-extra.json";
const IMG = "public/exercises/x";

const RU = {
  abdominals: "Пресс", hamstrings: "Бицепс бедра", adductors: "Приводящие мышцы бедра", quadriceps: "Квадрицепс",
  biceps: "Бицепс", chest: "Грудь", "middle back": "Середина спины", calves: "Икры", glutes: "Ягодицы",
  "lower back": "Поясница", lats: "Широчайшие", triceps: "Трицепс", traps: "Трапеция", forearms: "Предплечья",
  neck: "Шея", abductors: "Отводящие мышцы бедра", shoulders: "Дельты",
};
const GROUP = {
  abdominals: "abs", hamstrings: "legs", adductors: "legs", quadriceps: "legs", calves: "legs", glutes: "legs", abductors: "legs",
  biceps: "biceps", triceps: "triceps", forearms: "forearms", chest: "chest",
  "middle back": "back", "lower back": "back", lats: "back", traps: "back", neck: "back",
};
const DELT = { rear_delt: "Задняя дельта", side_delt: "Средняя дельта", front_delt: "Передняя дельта" };
const EQUIP = {
  "body only": "Без оборудования", machine: "Тренажёр", other: "Другое", "foam roll": "Массажный ролик", kettlebells: "Гиря",
  dumbbell: "Гантели", cable: "Блок", barbell: "Штанга", bands: "Резиновая лента", "medicine ball": "Медбол",
  "exercise ball": "Фитбол", "e-z curl bar": "EZ-гриф",
};
const delt = (name) =>
  /rear|reverse fl|face pull|bent[- ]over.*(raise|fly)/i.test(name) ? "rear_delt" : /lateral|side/i.test(name) ? "side_delt" : "front_delt";
const label = (m, name) => (m === "shoulders" ? DELT[delt(name)] : RU[m]);

const used = new Set(EXERCISES.map((e) => e.photo).filter(Boolean));
const taken = new Set(EXERCISES.map((e) => e.id));
const all = (src ? JSON.parse(readFileSync(`${src}/dist/exercises.json`, "utf8")) : []).filter((e) => !used.has(e.id));

function base(e) {
  let id = e.id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (taken.has(id)) id = `x-${id}`;
  const m = e.primaryMuscles[0];
  const equipment = e.equipment ?? "body only";
  const time = e.category === "stretching" || e.category === "cardio" || (e.force === "static" && equipment === "body only");
  return {
    id, muscle: m === "shoulders" ? delt(e.name) : GROUP[m],
    primary: e.primaryMuscles.map((x) => label(x, e.name)).join(", "),
    secondary: e.secondaryMuscles.map((x) => label(x, e.name)).join(", ") || "—",
    equipment: EQUIP[equipment],
    kind: time ? "time" : equipment === "body only" ? "bodyweight" : "weight",
    step: ["dumbbell", "kettlebells"].includes(equipment) ? 2 : ["barbell", "machine", "cable", "e-z curl bar"].includes(equipment) ? 2.5 : 1,
    photos: e.images.slice(0, 2).map((_, i) => `/exercises/x/${id}-${i}.webp`),
  };
}

const SYSTEM = `Ты опытный тренер и переводчик. Переведи упражнения на русский для фитнес-приложения.
Для каждого упражнения верни:
- name: короткое русское название, как говорят в русскоязычных залах, до 40 символов, без кавычек;
- steps: 3–5 шагов техники, каждый одно короткое предложение на русском, по смыслу исходной инструкции;
- mistakes: 2–3 частые ошибки в этом упражнении, коротко, на русском.
Пиши только по-русски, на «вы» не обращайся, используй повелительное наклонение («Возьмите», «Опустите»). id верни без изменений.`;
const SCHEMA = {
  type: "object", additionalProperties: false, required: ["items"],
  properties: { items: { type: "array", items: {
    type: "object", additionalProperties: false, required: ["id", "name", "steps", "mistakes"],
    properties: { id: { type: "string" }, name: { type: "string" }, steps: { type: "array", items: { type: "string" } }, mistakes: { type: "array", items: { type: "string" } } },
  } } },
};

if (mode === "images") {
  mkdirSync(IMG, { recursive: true });
  let n = 0;
  for (const e of all) {
    const { id } = base(e);
    for (const [i, file] of e.images.slice(0, 2).entries()) {
      const out = `${IMG}/${id}-${i}.webp`;
      if (existsSync(out)) continue;
      await sharp(`${src}/exercises/${file}`).resize({ width: 480 }).webp({ quality: 68 }).toFile(out);
      n++;
    }
  }
  console.log("Картинок:", n, "упражнений:", all.length);
} else if (mode === "names") {
  const fix = JSON.parse(readFileSync("scripts/exercise-names.json", "utf8"));
  const done = JSON.parse(readFileSync(OUT, "utf8"));
  for (const e of done) e.name = (fix[e.id] ?? e.name).replace(/[«»"]/g, "").replace(/\s+/g, " ").trim();
  done.sort((a, b) => a.name.localeCompare(b.name, "ru"));
  writeFileSync(OUT, JSON.stringify(done, null, 0).replace(/\},\{/g, "},\n{"));
  const seen = new Map();
  for (const e of [...EXERCISES, ...done]) {
    const k = e.name.toLowerCase();
    if (seen.has(k)) console.log("Повтор:", e.name, seen.get(k), e.id);
    seen.set(k, e.id);
  }
  console.log("Применено правок:", done.filter((e) => fix[e.id]).length, "из", done.length);
} else if (mode === "translate") {
  const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];
  const have = new Set(done.map((e) => e.id));
  const todo = all.filter((e) => !have.has(base(e).id));
  const models = (process.env.TRANSLATE_MODELS ?? "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",");
  console.log(`Осталось перевести: ${todo.length}`);
  for (let i = 0; i < todo.length && models.length; ) {
    const batch = todo.slice(i, i + 8);
    const res = await translate(batch, models[0]);
    if (res === "limit") { console.log(`Лимит ${models[0]} на сегодня исчерпан`); models.shift(); continue; }
    if (!res) { i += batch.length; continue; }
    for (const e of batch) {
      const r = res.find((x) => x.id === e.id);
      if (!r || !r.name || r.name.length > 60 || r.steps.length < 2) { console.error("Пропущено:", e.id); continue; }
      done.push({ ...base(e), name: r.name.trim(), steps: r.steps.slice(0, 6), mistakes: r.mistakes.slice(0, 3) });
    }
    done.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    writeFileSync(OUT, JSON.stringify(done, null, 0).replace(/\},\{/g, "},\n{"));
    i += batch.length;
    console.log(`Готово ${done.length} (${models[0]})`);
  }
}

async function translate(batch, model) {
  const input = batch.map((e) => ({ id: e.id, name: e.name, equipment: e.equipment, instructions: e.instructions.join(" ") }));
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model, reasoning_effort: "low", max_completion_tokens: 4000,
        messages: [{ role: "system", content: SYSTEM }, { role: "user", content: JSON.stringify(input) }],
        response_format: { type: "json_schema", json_schema: { name: "exercises", strict: true, schema: SCHEMA } },
      }),
    });
    if (r.status === 429) {
      const body = await r.text();
      if (/per day|RPD|TPD/i.test(body)) return "limit";
      const wait = Number(r.headers.get("retry-after") ?? 20);
      await new Promise((ok) => setTimeout(ok, (wait + 1) * 1000));
      continue;
    }
    if (!r.ok) { console.error(r.status, (await r.text()).slice(0, 300)); return null; }
    try { return JSON.parse((await r.json()).choices[0].message.content).items; } catch { console.error("Неверный JSON"); }
  }
  return null;
}
