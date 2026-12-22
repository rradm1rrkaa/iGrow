CREATE TABLE "ai_usage" (
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"n" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ai_usage_user_date_uq" ON "ai_usage" USING btree ("user_id","date");