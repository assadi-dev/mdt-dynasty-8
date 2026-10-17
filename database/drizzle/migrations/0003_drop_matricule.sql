ALTER TABLE "employees" DROP CONSTRAINT "employees_matricule_unique";--> statement-breakpoint
ALTER TABLE "employees" DROP COLUMN "matricule";--> statement-breakpoint
DROP SEQUENCE "public"."employee_matricule_seq";