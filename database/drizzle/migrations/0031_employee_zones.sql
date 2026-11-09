CREATE TABLE "employee_zones" (
	"employee_id" text NOT NULL,
	"zone_id" text NOT NULL,
	CONSTRAINT "employee_zones_employee_id_zone_id_pk" PRIMARY KEY("employee_id","zone_id")
);
--> statement-breakpoint
ALTER TABLE "employee_zones" ADD CONSTRAINT "employee_zones_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_zones" ADD CONSTRAINT "employee_zones_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "employee_zones_zone_id_idx" ON "employee_zones" USING btree ("zone_id");