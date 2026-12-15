import { pgSchema, text, uuid } from "drizzle-orm/pg-core";

// Таблицей управляет Neon Auth: здесь она только для внешних ключей.
// Файл не входит в schema.ts, поэтому drizzle-kit не пытается её создавать.
export const authUser = pgSchema("neon_auth").table("user", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull(),
});
