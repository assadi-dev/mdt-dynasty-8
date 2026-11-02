CREATE TABLE "decorators" (
	"id" text PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"phone" text,
	"email" text,
	"experience" text,
	"average_creation_time" text,
	"decoration_type" text,
	"photo_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "decorators" ADD CONSTRAINT "decorators_photo_id_medias_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;