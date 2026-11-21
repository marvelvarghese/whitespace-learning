import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "cms"."enum_lessons_video_source" AS ENUM('upload', 'youtube', 'vimeo', 'gdrive', 'link');
  CREATE TYPE "cms"."enum_lesson_files_kind" AS ENUM('video', 'document');
  CREATE TYPE "cms"."enum_lesson_files_status" AS ENUM('empty', 'uploading', 'ready');
  CREATE TABLE "cms"."lessons_transcript" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"at" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "cms"."lessons_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"lesson_files_id" uuid
  );
  
  CREATE TABLE "cms"."lesson_files" (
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
  
  ALTER TABLE "cms"."lessons" ADD COLUMN "video_source" "cms"."enum_lessons_video_source" DEFAULT 'link';
  ALTER TABLE "cms"."lessons" ADD COLUMN "video_file_id" uuid;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "lesson_files_id" uuid;
  ALTER TABLE "cms"."lessons_transcript" ADD CONSTRAINT "lessons_transcript_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."lessons_rels" ADD CONSTRAINT "lessons_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."lessons_rels" ADD CONSTRAINT "lessons_rels_lesson_files_fk" FOREIGN KEY ("lesson_files_id") REFERENCES "cms"."lesson_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."lesson_files" ADD CONSTRAINT "lesson_files_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."lesson_files" ADD CONSTRAINT "lesson_files_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "lessons_transcript_order_idx" ON "cms"."lessons_transcript" USING btree ("_order");
  CREATE INDEX "lessons_transcript_parent_id_idx" ON "cms"."lessons_transcript" USING btree ("_parent_id");
  CREATE INDEX "lessons_rels_order_idx" ON "cms"."lessons_rels" USING btree ("order");
  CREATE INDEX "lessons_rels_parent_idx" ON "cms"."lessons_rels" USING btree ("parent_id");
  CREATE INDEX "lessons_rels_path_idx" ON "cms"."lessons_rels" USING btree ("path");
  CREATE INDEX "lessons_rels_lesson_files_id_idx" ON "cms"."lessons_rels" USING btree ("lesson_files_id");
  CREATE INDEX "lesson_files_course_idx" ON "cms"."lesson_files" USING btree ("course_id");
  CREATE INDEX "lesson_files_tenant_idx" ON "cms"."lesson_files" USING btree ("tenant_id");
  CREATE INDEX "lesson_files_updated_at_idx" ON "cms"."lesson_files" USING btree ("updated_at");
  CREATE INDEX "lesson_files_created_at_idx" ON "cms"."lesson_files" USING btree ("created_at");
  ALTER TABLE "cms"."lessons" ADD CONSTRAINT "lessons_video_file_id_lesson_files_id_fk" FOREIGN KEY ("video_file_id") REFERENCES "cms"."lesson_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lesson_files_fk" FOREIGN KEY ("lesson_files_id") REFERENCES "cms"."lesson_files"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "lessons_video_file_idx" ON "cms"."lessons" USING btree ("video_file_id");
  CREATE INDEX "payload_locked_documents_rels_lesson_files_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("lesson_files_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."lessons_transcript" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."lessons_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."lesson_files" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cms"."lessons_transcript" CASCADE;
  DROP TABLE "cms"."lessons_rels" CASCADE;
  DROP TABLE "cms"."lesson_files" CASCADE;
  ALTER TABLE "cms"."lessons" DROP CONSTRAINT "lessons_video_file_id_lesson_files_id_fk";
  
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_lesson_files_fk";
  
  DROP INDEX "cms"."lessons_video_file_idx";
  DROP INDEX "cms"."payload_locked_documents_rels_lesson_files_id_idx";
  ALTER TABLE "cms"."lessons" DROP COLUMN "video_source";
  ALTER TABLE "cms"."lessons" DROP COLUMN "video_file_id";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "lesson_files_id";
  DROP TYPE "cms"."enum_lessons_video_source";
  DROP TYPE "cms"."enum_lesson_files_kind";
  DROP TYPE "cms"."enum_lesson_files_status";`)
}
