-- Generated from apps/cms/payload-migrations/20261121_152957_ws4_notes.ts
-- by apps/cms/scripts/payload-migration-to-sql.mjs. Do not edit by hand:
-- change the collection, run `payload migrate:create`, and convert again.

CREATE SCHEMA IF NOT EXISTS cms;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_notes_colour" AS ENUM('yellow', 'mint', 'sky', 'lilac', 'peach');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_notes_source" AS ENUM('video', 'thread', 'file', 'lesson', 'course', 'none');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE TABLE IF NOT EXISTS "cms"."notes" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"learner_id" uuid,
  	"tenant_id" uuid,
  	"course_id" uuid,
  	"text" varchar NOT NULL,
  	"colour" "cms"."enum_notes_colour" DEFAULT 'yellow',
  	"pinned" boolean DEFAULT false,
  	"source" "cms"."enum_notes_source" DEFAULT 'course',
  	"lesson_id" uuid,
  	"thread_id" uuid,
  	"file_id" uuid,
  	"at" numeric,
  	"quote" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
CREATE TABLE IF NOT EXISTS "cms"."notes_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "notes_id" uuid;
DO $$ BEGIN
  ALTER TABLE "cms"."notes" ADD CONSTRAINT "notes_learner_id_learners_id_fk" FOREIGN KEY ("learner_id") REFERENCES "cms"."learners"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."notes" ADD CONSTRAINT "notes_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."notes" ADD CONSTRAINT "notes_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."notes" ADD CONSTRAINT "notes_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "cms"."lessons"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."notes" ADD CONSTRAINT "notes_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "cms"."threads"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."notes" ADD CONSTRAINT "notes_file_id_lesson_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "cms"."lesson_files"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."notes_texts" ADD CONSTRAINT "notes_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."notes"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "notes_learner_idx" ON "cms"."notes" USING btree ("learner_id");
CREATE INDEX IF NOT EXISTS "notes_tenant_idx" ON "cms"."notes" USING btree ("tenant_id");
CREATE INDEX IF NOT EXISTS "notes_course_idx" ON "cms"."notes" USING btree ("course_id");
CREATE INDEX IF NOT EXISTS "notes_pinned_idx" ON "cms"."notes" USING btree ("pinned");
CREATE INDEX IF NOT EXISTS "notes_lesson_idx" ON "cms"."notes" USING btree ("lesson_id");
CREATE INDEX IF NOT EXISTS "notes_thread_idx" ON "cms"."notes" USING btree ("thread_id");
CREATE INDEX IF NOT EXISTS "notes_file_idx" ON "cms"."notes" USING btree ("file_id");
CREATE INDEX IF NOT EXISTS "notes_updated_at_idx" ON "cms"."notes" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "notes_created_at_idx" ON "cms"."notes" USING btree ("created_at");
CREATE INDEX IF NOT EXISTS "notes_texts_order_parent" ON "cms"."notes_texts" USING btree ("order","parent_id");
DO $$ BEGIN
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notes_fk" FOREIGN KEY ("notes_id") REFERENCES "cms"."notes"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_notes_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("notes_id");
