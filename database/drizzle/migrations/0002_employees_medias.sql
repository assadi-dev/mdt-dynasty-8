CREATE TYPE "public"."employee_gender" AS ENUM('male', 'female');--> statement-breakpoint
CREATE SEQUENCE "public"."employee_matricule_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "employee_sectors" (
	"employee_id" text NOT NULL,
	"sector" text NOT NULL,
	CONSTRAINT "employee_sectors_employee_id_sector_pk" PRIMARY KEY("employee_id","sector")
);
--> statement-breakpoint
CREATE TABLE "employees" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"gender" "employee_gender",
	"birth_date" date,
	"phone" text,
	"iban" text,
	"matricule" text DEFAULT 'D8-' || lpad(nextval('employee_matricule_seq')::text, 4, '0') NOT NULL,
	"photo_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "employees_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "employees_matricule_unique" UNIQUE("matricule")
);
--> statement-breakpoint
CREATE TABLE "medias" (
	"id" text PRIMARY KEY NOT NULL,
	"original_name" text NOT NULL,
	"size" bigint NOT NULL,
	"mimetype" text NOT NULL,
	"extension" text NOT NULL,
	"key" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "medias_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "employee_sectors" ADD CONSTRAINT "employee_sectors_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employees" ADD CONSTRAINT "employees_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employees" ADD CONSTRAINT "employees_photo_id_medias_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;