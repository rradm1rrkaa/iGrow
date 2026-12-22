import {
  boolean, date, index, integer, jsonb, pgTable, real, serial, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { authUser } from "./auth-schema";

export type WorkoutNote = { exerciseId: string; name: string; text: string };

const owner = () => uuid("user_id").notNull().references(() => authUser.id, { onDelete: "cascade" });

export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey().references(() => authUser.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sex: text("sex").$type<"male" | "female">().notNull(),
  age: integer("age").notNull(),
  heightCm: real("height_cm").notNull(),
  weightKg: real("weight_kg").notNull(),
  activity: text("activity").$type<"low" | "light" | "medium" | "high" | "extreme">().notNull(),
  goal: text("goal").$type<"gain" | "keep" | "cut">().notNull(),
  timezone: text("timezone").notNull().default("Asia/Almaty"),
  // Состояние программы: болезнь, возвращение после паузы, разгрузка, внеплановый отдых
  frozenSince: date("frozen_since"),
  rehabFrom: date("rehab_from"),
  lightNext: boolean("light_next").notNull().default(false),
  deloadFrom: date("deload_from"),
  restOn: date("rest_on"),
  // Купленные украшения, которые сейчас надеты
  equipped: jsonb("equipped").$type<{ title?: string; icon?: string; effect?: string }>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const exercises = pgTable("exercises", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  muscle: text("muscle").notNull(),
  primary: text("primary_muscles").notNull(),
  secondary: text("secondary_muscles").notNull(),
  equipment: text("equipment").notNull(),
  kind: text("kind").$type<"weight" | "bodyweight" | "time">().notNull().default("weight"),
  step: real("step").notNull().default(2.5),
  steps: jsonb("steps").$type<string[]>().notNull(),
  mistakes: jsonb("mistakes").$type<string[]>().notNull(),
  photos: jsonb("photos").$type<string[]>().notNull(),
}, (t) => [index("exercises_muscle_idx").on(t.muscle)]);

export const programs = pgTable("programs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("programs_user_idx").on(t.userId)]);

export const programDays = pgTable("program_days", {
  id: uuid("id").primaryKey().defaultRandom(),
  programId: uuid("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
  weekday: integer("weekday").notNull(), // 1 = понедельник … 7 = воскресенье
  name: text("name").notNull(),
}, (t) => [uniqueIndex("program_days_weekday_uq").on(t.programId, t.weekday)]);

export const programExercises = pgTable("program_exercises", {
  id: uuid("id").primaryKey().defaultRandom(),
  dayId: uuid("day_id").notNull().references(() => programDays.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id").notNull().references(() => exercises.id),
  position: integer("position").notNull(),
  sets: integer("sets").notNull(),
  repsMin: integer("reps_min").notNull(),
  repsMax: integer("reps_max").notNull(),
  weight: real("weight"),
  rir: text("rir").notNull().default("2"),
  restSec: integer("rest_sec").notNull().default(120),
}, (t) => [index("program_exercises_day_idx").on(t.dayId)]);

export const workouts = pgTable("workouts", {
  id: uuid("id").primaryKey(), // id создаёт клиент: повторная отправка не задвоит тренировку
  userId: owner(),
  name: text("name").notNull(),
  date: date("date").notNull(),
  durationSec: integer("duration_sec"),
  mode: text("mode").$type<"normal" | "deload" | "rehab">().notNull().default("normal"),
  // Комментарии к упражнениям, в том числе к пропущенным
  notes: jsonb("notes").$type<WorkoutNote[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("workouts_user_date_idx").on(t.userId, t.date)]);

export const sets = pgTable("sets", {
  id: uuid("id").primaryKey().defaultRandom(),
  workoutId: uuid("workout_id").notNull().references(() => workouts.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id").notNull().references(() => exercises.id),
  position: integer("position").notNull(),
  setNo: integer("set_no").notNull(),
  weight: real("weight"), // null = вес не записан или упражнение без веса
  reps: integer("reps").notNull(), // для упражнений на время здесь секунды
  rir: text("rir"), // текст, чтобы не терять пометки «3+» и «2–3»
}, (t) => [index("sets_workout_idx").on(t.workoutId), index("sets_exercise_idx").on(t.exerciseId)]);

export const bodyWeights = pgTable("body_weights", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  date: date("date").notNull(),
  kg: real("kg").notNull(),
}, (t) => [uniqueIndex("body_weights_user_date_uq").on(t.userId, t.date)]);

export const wellbeingLogs = pgTable("wellbeing_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  date: date("date").notNull(),
  state: text("state").$type<"soreness" | "hangover" | "sick" | "overtrained" | "better">().notNull(),
  severity: integer("severity").notNull(),
  muscle: text("muscle"),
  comment: text("comment").notNull().default(""),
  verdict: text("verdict").notNull(),
  advice: text("advice"), // совет ИИ-тренера, создаётся по кнопке
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("wellbeing_user_date_idx").on(t.userId, t.date)]);

export const foods = pgTable("foods", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").references(() => authUser.id, { onDelete: "cascade" }), // null = общая база
  name: text("name").notNull(),
  category: text("category").notNull(),
  kcal: real("kcal").notNull(),
  protein: real("protein").notNull(),
  fat: real("fat").notNull(),
  carbs: real("carbs").notNull(),
  measures: jsonb("measures").$type<{ label: string; grams: number }[]>().notNull().default([]),
}, (t) => [index("foods_user_idx").on(t.userId)]);

export const foodLogs = pgTable("food_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  date: date("date").notNull(),
  meal: text("meal").$type<"breakfast" | "lunch" | "dinner" | "snack">().notNull(),
  foodId: integer("food_id").references(() => foods.id, { onDelete: "set null" }),
  // Снимок на момент записи: правка продукта не меняет историю
  name: text("name").notNull(),
  grams: real("grams").notNull(),
  kcal: real("kcal").notNull(),
  protein: real("protein").notNull(),
  fat: real("fat").notNull(),
  carbs: real("carbs").notNull(),
}, (t) => [index("food_logs_user_date_idx").on(t.userId, t.date)]);

// Переписка с ИИ-тренером. По ней же считается дневной лимит вопросов.
export const coachMessages = pgTable("coach_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  role: text("role").$type<"user" | "assistant">().notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("coach_messages_user_idx").on(t.userId, t.createdAt)]);

// Журнал гирек: начисления с плюсом, покупки с минусом, баланс — сумма.
// Ключ уникален для человека, поэтому одну награду нельзя забрать дважды.
export const coinEvents = pgTable("coin_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  key: text("key").notNull(),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("coin_events_user_key_uq").on(t.userId, t.key)]);

// Обращения к ИИ по дням. Отдельно от переписки: очистка чата лимит не сбрасывает.
export const aiUsage = pgTable("ai_usage", {
  userId: owner(),
  date: date("date").notNull(),
  n: integer("n").notNull().default(1),
}, (t) => [uniqueIndex("ai_usage_user_date_uq").on(t.userId, t.date)]);
