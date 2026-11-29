CREATE TYPE "public"."level_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TABLE "level_definitions" (
	"id" text PRIMARY KEY NOT NULL,
	"game_id" text NOT NULL,
	"number" integer NOT NULL,
	"difficulty" "level_difficulty" NOT NULL,
	"data" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "level_definitions_number_check" CHECK ("level_definitions"."number" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "level_definitions_game_number_unique" ON "level_definitions" USING btree ("game_id","number");