import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "cms"."enum_courses_access_mode" AS ENUM('open', 'invite', 'hidden');
  CREATE TYPE "cms"."enum__courses_v_version_access_mode" AS ENUM('open', 'invite', 'hidden');
  CREATE TYPE "cms"."enum_access_grants_source" AS ENUM('granted', 'request');
  CREATE TYPE "cms"."enum_access_requests_status" AS ENUM('pending', 'approved', 'declined');
  CREATE TABLE "cms"."access_grants" (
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
  
  CREATE TABLE "cms"."access_requests" (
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
  
  ALTER TABLE "cms"."courses" ADD COLUMN "access_mode" "cms"."enum_courses_access_mode" DEFAULT 'open';
  ALTER TABLE "cms"."courses" ADD COLUMN "opens_at" timestamp(3) with time zone;
  ALTER TABLE "cms"."courses" ADD COLUMN "enrol_until" timestamp(3) with time zone;
  ALTER TABLE "cms"."courses" ADD COLUMN "prerequisite_id" uuid;
  ALTER TABLE "cms"."courses" ADD COLUMN "sequential" boolean DEFAULT false;
  ALTER TABLE "cms"."courses" ADD COLUMN "access_days" numeric;
  ALTER TABLE "cms"."_courses_v" ADD COLUMN "version_access_mode" "cms"."enum__courses_v_version_access_mode" DEFAULT 'open';
  ALTER TABLE "cms"."_courses_v" ADD COLUMN "version_opens_at" timestamp(3) with time zone;
  ALTER TABLE "cms"."_courses_v" ADD COLUMN "version_enrol_until" timestamp(3) with time zone;
  ALTER TABLE "cms"."_courses_v" ADD COLUMN "version_prerequisite_id" uuid;
  ALTER TABLE "cms"."_courses_v" ADD COLUMN "version_sequential" boolean DEFAULT false;
  ALTER TABLE "cms"."_courses_v" ADD COLUMN "version_access_days" numeric;
  ALTER TABLE "cms"."learners" ADD COLUMN "cohort" varchar;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "access_grants_id" uuid;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "access_requests_id" uuid;
  ALTER TABLE "cms"."access_grants" ADD CONSTRAINT "access_grants_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."access_grants" ADD CONSTRAINT "access_grants_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."access_grants" ADD CONSTRAINT "access_grants_learner_id_learners_id_fk" FOREIGN KEY ("learner_id") REFERENCES "cms"."learners"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."access_requests" ADD CONSTRAINT "access_requests_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."access_requests" ADD CONSTRAINT "access_requests_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."access_requests" ADD CONSTRAINT "access_requests_learner_id_learners_id_fk" FOREIGN KEY ("learner_id") REFERENCES "cms"."learners"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "access_grants_course_idx" ON "cms"."access_grants" USING btree ("course_id");
  CREATE INDEX "access_grants_tenant_idx" ON "cms"."access_grants" USING btree ("tenant_id");
  CREATE INDEX "access_grants_learner_idx" ON "cms"."access_grants" USING btree ("learner_id");
  CREATE INDEX "access_grants_cohort_idx" ON "cms"."access_grants" USING btree ("cohort");
  CREATE INDEX "access_grants_updated_at_idx" ON "cms"."access_grants" USING btree ("updated_at");
  CREATE INDEX "access_grants_created_at_idx" ON "cms"."access_grants" USING btree ("created_at");
  CREATE INDEX "access_requests_course_idx" ON "cms"."access_requests" USING btree ("course_id");
  CREATE INDEX "access_requests_tenant_idx" ON "cms"."access_requests" USING btree ("tenant_id");
  CREATE INDEX "access_requests_learner_idx" ON "cms"."access_requests" USING btree ("learner_id");
  CREATE INDEX "access_requests_status_idx" ON "cms"."access_requests" USING btree ("status");
  CREATE INDEX "access_requests_updated_at_idx" ON "cms"."access_requests" USING btree ("updated_at");
  CREATE INDEX "access_requests_created_at_idx" ON "cms"."access_requests" USING btree ("created_at");
  ALTER TABLE "cms"."courses" ADD CONSTRAINT "courses_prerequisite_id_courses_id_fk" FOREIGN KEY ("prerequisite_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."_courses_v" ADD CONSTRAINT "_courses_v_version_prerequisite_id_courses_id_fk" FOREIGN KEY ("version_prerequisite_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_access_grants_fk" FOREIGN KEY ("access_grants_id") REFERENCES "cms"."access_grants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_access_requests_fk" FOREIGN KEY ("access_requests_id") REFERENCES "cms"."access_requests"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "courses_prerequisite_idx" ON "cms"."courses" USING btree ("prerequisite_id");
  CREATE INDEX "_courses_v_version_version_prerequisite_idx" ON "cms"."_courses_v" USING btree ("version_prerequisite_id");
  CREATE INDEX "learners_cohort_idx" ON "cms"."learners" USING btree ("cohort");
  CREATE INDEX "payload_locked_documents_rels_access_grants_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("access_grants_id");
  CREATE INDEX "payload_locked_documents_rels_access_requests_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("access_requests_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."access_grants" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."access_requests" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cms"."access_grants" CASCADE;
  DROP TABLE "cms"."access_requests" CASCADE;
  ALTER TABLE "cms"."courses" DROP CONSTRAINT "courses_prerequisite_id_courses_id_fk";
  
  ALTER TABLE "cms"."_courses_v" DROP CONSTRAINT "_courses_v_version_prerequisite_id_courses_id_fk";
  
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_access_grants_fk";
  
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_access_requests_fk";
  
  DROP INDEX "cms"."courses_prerequisite_idx";
  DROP INDEX "cms"."_courses_v_version_version_prerequisite_idx";
  DROP INDEX "cms"."learners_cohort_idx";
  DROP INDEX "cms"."payload_locked_documents_rels_access_grants_id_idx";
  DROP INDEX "cms"."payload_locked_documents_rels_access_requests_id_idx";
  ALTER TABLE "cms"."courses" DROP COLUMN "access_mode";
  ALTER TABLE "cms"."courses" DROP COLUMN "opens_at";
  ALTER TABLE "cms"."courses" DROP COLUMN "enrol_until";
  ALTER TABLE "cms"."courses" DROP COLUMN "prerequisite_id";
  ALTER TABLE "cms"."courses" DROP COLUMN "sequential";
  ALTER TABLE "cms"."courses" DROP COLUMN "access_days";
  ALTER TABLE "cms"."_courses_v" DROP COLUMN "version_access_mode";
  ALTER TABLE "cms"."_courses_v" DROP COLUMN "version_opens_at";
  ALTER TABLE "cms"."_courses_v" DROP COLUMN "version_enrol_until";
  ALTER TABLE "cms"."_courses_v" DROP COLUMN "version_prerequisite_id";
  ALTER TABLE "cms"."_courses_v" DROP COLUMN "version_sequential";
  ALTER TABLE "cms"."_courses_v" DROP COLUMN "version_access_days";
  ALTER TABLE "cms"."learners" DROP COLUMN "cohort";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "access_grants_id";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "access_requests_id";
  DROP TYPE "cms"."enum_courses_access_mode";
  DROP TYPE "cms"."enum__courses_v_version_access_mode";
  DROP TYPE "cms"."enum_access_grants_source";
  DROP TYPE "cms"."enum_access_requests_status";`)
}
