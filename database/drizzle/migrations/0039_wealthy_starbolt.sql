CREATE TABLE "decorator_works" (
	"id" text PRIMARY KEY NOT NULL,
	"decorator_id" text NOT NULL,
	"media_id" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "decorator_works_media_id_unique" UNIQUE("media_id")
);
--> statement-breakpoint
ALTER TABLE "decorator_works" ADD CONSTRAINT "decorator_works_decorator_id_decorators_id_fk" FOREIGN KEY ("decorator_id") REFERENCES "public"."decorators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decorator_works" ADD CONSTRAINT "decorator_works_media_id_medias_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."medias"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "decorator_works_order_idx" ON "decorator_works" USING btree ("decorator_id","position");