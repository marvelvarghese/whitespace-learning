-- Generated from apps/cms/payload-migrations/20261121_161300_ap1_access.ts
-- by apps/cms/scripts/payload-migration-to-sql.mjs. Do not edit by hand:
-- change the collection, run `payload migrate:create`, and convert again.

CREATE SCHEMA IF NOT EXISTS cms;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_courses_access_mode" AS ENUM('open', 'invite', 'hidden');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE "cms"."enum__courses_v_version_access_mode" AS ENUM('open', 'invite', 'hidden');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_access_grants_source" AS ENUM('granted', 'request');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_access_requests_status" AS ENUM('pending', 'approved', 'declined');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE TABLE IF NOT EXISTS "cms"."access_grants" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"course_id" uuid NOT NULL,
  	"tenant_id" uuid,
  	"learner_id" uuid,
  	"cohort" varchar,
  	"learner_name" varchar,
  	"label" varchar,
  	"source" "cms"."enum_access_grants_source" DEFAULT 'granted',
  	"granted_by_name" varchar,
  	"ends_at" timestamp(3) with time zone,
  	"revoked" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
CREATE TABLE IF NOT EXISTS "cms"."access_requests" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"course_id" uuid NOT NULL,
  	"tenant_id" uuid,
  	"learner_id" uuid NOT NULL,
  	"learner_name" varchar,
  	"message" varchar,
  	"status" "cms"."enum_access_requests_status" DEFAULT 'pending' NOT NULL,
  	"decided_by_name" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
ALTER TABLE "cms"."courses" ADD COLUMN IF NOT EXISTS "access_mode" "cms"."enum_courses_access_mode" DEFAULT 'open';
ALTER TABLE "cms"."courses" ADD COLUMN IF NOT EXISTS "opens_at" timestamp(3) with time zone;
ALTER TABLE "cms"."courses" ADD COLUMN IF NOT EXISTS "enrol_until" timestamp(3) with time zone;
ALTER TABLE "cms"."courses" ADD COLUMN IF NOT EXISTS "prerequisite_id" uuid;
ALTER TABLE "cms"."courses" ADD COLUMN IF NOT EXISTS "sequential" boolean DEFAULT false;
ALTER TABLE "cms"."courses" ADD COLUMN IF NOT EXISTS "access_days" numeric;
ALTER TABLE "cms"."_courses_v" ADD COLUMN IF NOT EXISTS "version_access_mode" "cms"."enum__courses_v_version_access_mode" DEFAULT 'open';
ALTER TABLE "cms"."_courses_v" ADD COLUMN IF NOT EXISTS "version_opens_at" timestamp(3) with time zone;
ALTER TABLE "cms"."_courses_v" ADD COLUMN IF NOT EXISTS "version_enrol_until" timestamp(3) with time zone;
ALTER TABLE "cms"."_courses_v" ADD COLUMN IF NOT EXISTS "version_prerequisite_id" uuid;
ALTER TABLE "cms"."_courses_v" ADD COLUMN IF NOT EXISTS "version_sequential" boolean DEFAULT false;
ALTER TABLE "cms"."_courses_v" ADD COLUMN IF NOT EXISTS "version_access_days" numeric;
ALTER TABLE "cms"."learners" ADD COLUMN IF NOT EXISTS "cohort" varchar;
ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "access_grants_id" uuid;
ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "access_requests_id" uuid;
DO $$ BEGIN
  ALTER TABLE "cms"."access_grants" ADD CONSTRAINT "access_grants_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."access_grants" ADD CONSTRAINT "access_grants_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."access_grants" ADD CONSTRAINT "access_grants_learner_id_learners_id_fk" FOREIGN KEY ("learner_id") REFERENCES "cms"."learners"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."access_requests" ADD CONSTRAINT "access_requests_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."access_requests" ADD CONSTRAINT "access_requests_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."access_requests" ADD CONSTRAINT "access_requests_learner_id_learners_id_fk" FOREIGN KEY ("learner_id") REFERENCES "cms"."learners"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "access_grants_course_idx" ON "cms"."access_grants" USING btree ("course_id");
CREATE INDEX IF NOT EXISTS "access_grants_tenant_idx" ON "cms"."access_grants" USING btree ("tenant_id");
CREATE INDEX IF NOT EXISTS "access_grants_learner_idx" ON "cms"."access_grants" USING btree ("learner_id");
CREATE INDEX IF NOT EXISTS "access_grants_cohort_idx" ON "cms"."access_grants" USING btree ("cohort");
CREATE INDEX IF NOT EXISTS "access_grants_updated_at_idx" ON "cms"."access_grants" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "access_grants_created_at_idx" ON "cms"."access_grants" USING btree ("created_at");
CREATE INDEX IF NOT EXISTS "access_requests_course_idx" ON "cms"."access_requests" USING btree ("course_id");
CREATE INDEX IF NOT EXISTS "access_requests_tenant_idx" ON "cms"."access_requests" USING btree ("tenant_id");
CREATE INDEX IF NOT EXISTS "access_requests_learner_idx" ON "cms"."access_requests" USING btree ("learner_id");
CREATE INDEX IF NOT EXISTS "access_requests_status_idx" ON "cms"."access_requests" USING btree ("status");
CREATE INDEX IF NOT EXISTS "access_requests_updated_at_idx" ON "cms"."access_requests" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "access_requests_created_at_idx" ON "cms"."access_requests" USING btree ("created_at");
DO $$ BEGIN
  ALTER TABLE "cms"."courses" ADD CONSTRAINT "courses_prerequisite_id_courses_id_fk" FOREIGN KEY ("prerequisite_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."_courses_v" ADD CONSTRAINT "_courses_v_version_prerequisite_id_courses_id_fk" FOREIGN KEY ("version_prerequisite_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_access_grants_fk" FOREIGN KEY ("access_grants_id") REFERENCES "cms"."access_grants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_access_requests_fk" FOREIGN KEY ("access_requests_id") REFERENCES "cms"."access_requests"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "courses_prerequisite_idx" ON "cms"."courses" USING btree ("prerequisite_id");
CREATE INDEX IF NOT EXISTS "_courses_v_version_version_prerequisite_idx" ON "cms"."_courses_v" USING btree ("version_prerequisite_id");
CREATE INDEX IF NOT EXISTS "learners_cohort_idx" ON "cms"."learners" USING btree ("cohort");
CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_access_grants_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("access_grants_id");
CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_access_requests_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("access_requests_id");
