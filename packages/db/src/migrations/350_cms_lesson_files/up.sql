-- Generated from apps/cms/payload-migrations/20261121_150246_ws2_lesson_files.ts
-- by apps/cms/scripts/payload-migration-to-sql.mjs. Do not edit by hand:
-- change the collection, run `payload migrate:create`, and convert again.

CREATE SCHEMA IF NOT EXISTS cms;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_lessons_video_source" AS ENUM('upload', 'youtube', 'vimeo', 'gdrive', 'link');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_lesson_files_kind" AS ENUM('video', 'document');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE "cms"."enum_lesson_files_status" AS ENUM('empty', 'uploading', 'ready');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE TABLE IF NOT EXISTS "cms"."lessons_transcript" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"at" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
CREATE TABLE IF NOT EXISTS "cms"."lessons_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"lesson_files_id" uuid
  );
CREATE TABLE IF NOT EXISTS "cms"."lesson_files" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"course_id" uuid NOT NULL,
  	"tenant_id" uuid,
  	"title" varchar NOT NULL,
  	"kind" "cms"."enum_lesson_files_kind" DEFAULT 'document' NOT NULL,
  	"status" "cms"."enum_lesson_files_status" DEFAULT 'empty',
  	"filename" varchar,
  	"mime_type" varchar,
  	"size" numeric,
  	"object_key" varchar,
  	"upload_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
ALTER TABLE "cms"."lessons" ADD COLUMN IF NOT EXISTS "video_source" "cms"."enum_lessons_video_source" DEFAULT 'link';
ALTER TABLE "cms"."lessons" ADD COLUMN IF NOT EXISTS "video_file_id" uuid;
ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "lesson_files_id" uuid;
DO $$ BEGIN
  ALTER TABLE "cms"."lessons_transcript" ADD CONSTRAINT "lessons_transcript_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."lessons"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."lessons_rels" ADD CONSTRAINT "lessons_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."lessons"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."lessons_rels" ADD CONSTRAINT "lessons_rels_lesson_files_fk" FOREIGN KEY ("lesson_files_id") REFERENCES "cms"."lesson_files"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."lesson_files" ADD CONSTRAINT "lesson_files_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."lesson_files" ADD CONSTRAINT "lesson_files_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "lessons_transcript_order_idx" ON "cms"."lessons_transcript" USING btree ("_order");
CREATE INDEX IF NOT EXISTS "lessons_transcript_parent_id_idx" ON "cms"."lessons_transcript" USING btree ("_parent_id");
CREATE INDEX IF NOT EXISTS "lessons_rels_order_idx" ON "cms"."lessons_rels" USING btree ("order");
CREATE INDEX IF NOT EXISTS "lessons_rels_parent_idx" ON "cms"."lessons_rels" USING btree ("parent_id");
CREATE INDEX IF NOT EXISTS "lessons_rels_path_idx" ON "cms"."lessons_rels" USING btree ("path");
CREATE INDEX IF NOT EXISTS "lessons_rels_lesson_files_id_idx" ON "cms"."lessons_rels" USING btree ("lesson_files_id");
CREATE INDEX IF NOT EXISTS "lesson_files_course_idx" ON "cms"."lesson_files" USING btree ("course_id");
CREATE INDEX IF NOT EXISTS "lesson_files_tenant_idx" ON "cms"."lesson_files" USING btree ("tenant_id");
CREATE INDEX IF NOT EXISTS "lesson_files_updated_at_idx" ON "cms"."lesson_files" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "lesson_files_created_at_idx" ON "cms"."lesson_files" USING btree ("created_at");
DO $$ BEGIN
  ALTER TABLE "cms"."lessons" ADD CONSTRAINT "lessons_video_file_id_lesson_files_id_fk" FOREIGN KEY ("video_file_id") REFERENCES "cms"."lesson_files"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lesson_files_fk" FOREIGN KEY ("lesson_files_id") REFERENCES "cms"."lesson_files"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "lessons_video_file_idx" ON "cms"."lessons" USING btree ("video_file_id");
CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_lesson_files_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("lesson_files_id");
