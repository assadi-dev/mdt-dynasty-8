CREATE TABLE "employee_suspensions" (
	"id" text PRIMARY KEY NOT NULL,
	"employee_id" text NOT NULL,
	"reason" text NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"ended_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "employee_suspensions" ADD CONSTRAINT "employee_suspensions_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "employee_suspensions_employee_idx" ON "employee_suspensions" USING btree ("employee_id","started_at");