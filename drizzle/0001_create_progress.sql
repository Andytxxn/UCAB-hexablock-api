CREATE TABLE "level_records" (
	"user_id" uuid NOT NULL,
	"game_id" text NOT NULL,
	"level_number" integer NOT NULL,
	"stars" smallint NOT NULL,
	"best_score" integer NOT NULL,
	"completed" boolean NOT NULL,
	CONSTRAINT "level_records_pk" PRIMARY KEY("user_id","game_id","level_number"),
	CONSTRAINT "level_records_level_number_check" CHECK ("level_records"."level_number" >= 1),
	CONSTRAINT "level_records_stars_check" CHECK ("level_records"."stars" between 0 and 3),
	CONSTRAINT "level_records_best_score_check" CHECK ("level_records"."best_score" >= 0)
);
--> statement-breakpoint
CREATE TABLE "player_progress" (
	"user_id" uuid NOT NULL,
	"game_id" text NOT NULL,
	"high_score" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_progress_pk" PRIMARY KEY("user_id","game_id"),
	CONSTRAINT "player_progress_high_score_check" CHECK ("player_progress"."high_score" >= 0)
);
--> statement-breakpoint
ALTER TABLE "level_records" ADD CONSTRAINT "level_records_progress_fk" FOREIGN KEY ("user_id","game_id") REFERENCES "public"."player_progress"("user_id","game_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_progress" ADD CONSTRAINT "player_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;