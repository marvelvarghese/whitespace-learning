import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "cms"."enum_threads_status" AS ENUM('open', 'closed', 'hidden');
  CREATE TABLE "cms"."threads" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"course_id" uuid NOT NULL,
  	"tenant_id" uuid NOT NULL,
  	"lesson_id" uuid,
  	"anchor_seconds" numeric,
  	"title" varchar NOT NULL,
  	"body" varchar,
  	"author_key" varchar NOT NULL,
  	"author_name" varchar NOT NULL,
  	"author_is_staff" boolean DEFAULT false,
  	"status" "cms"."enum_threads_status" DEFAULT 'open' NOT NULL,
  	"closed_at" timestamp(3) with time zone,
  	"closed_by_name" varchar,
  	"reply_count" numeric DEFAULT 0,
  	"score" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cms"."thread_replies" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"thread_id" uuid NOT NULL,
  	"course_id" uuid NOT NULL,
  	"tenant_id" uuid NOT NULL,
  	"body" varchar NOT NULL,
  	"author_key" varchar NOT NULL,
  	"author_name" varchar NOT NULL,
  	"author_is_staff" boolean DEFAULT false,
  	"score" numeric DEFAULT 0,
  	"verified" boolean DEFAULT false,
  	"hidden" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cms"."thread_votes" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar NOT NULL,
  	"thread_id" uuid,
  	"reply_id" uuid,
  	"tenant_id" uuid,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "threads_id" uuid;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "thread_replies_id" uuid;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "thread_votes_id" uuid;
  ALTER TABLE "cms"."threads" ADD CONSTRAINT "threads_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."threads" ADD CONSTRAINT "threads_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."threads" ADD CONSTRAINT "threads_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "cms"."lessons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."thread_replies" ADD CONSTRAINT "thread_replies_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "cms"."threads"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."thread_replies" ADD CONSTRAINT "thread_replies_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "cms"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."thread_replies" ADD CONSTRAINT "thread_replies_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."thread_votes" ADD CONSTRAINT "thread_votes_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "cms"."threads"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."thread_votes" ADD CONSTRAINT "thread_votes_reply_id_thread_replies_id_fk" FOREIGN KEY ("reply_id") REFERENCES "cms"."thread_replies"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."thread_votes" ADD CONSTRAINT "thread_votes_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "cms"."tenants"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "threads_course_idx" ON "cms"."threads" USING btree ("course_id");
  CREATE INDEX "threads_tenant_idx" ON "cms"."threads" USING btree ("tenant_id");
  CREATE INDEX "threads_lesson_idx" ON "cms"."threads" USING btree ("lesson_id");
  CREATE INDEX "threads_author_key_idx" ON "cms"."threads" USING btree ("author_key");
  CREATE INDEX "threads_status_idx" ON "cms"."threads" USING btree ("status");
  CREATE INDEX "threads_updated_at_idx" ON "cms"."threads" USING btree ("updated_at");
  CREATE INDEX "threads_created_at_idx" ON "cms"."threads" USING btree ("created_at");
  CREATE INDEX "thread_replies_thread_idx" ON "cms"."thread_replies" USING btree ("thread_id");
  CREATE INDEX "thread_replies_course_idx" ON "cms"."thread_replies" USING btree ("course_id");
  CREATE INDEX "thread_replies_tenant_idx" ON "cms"."thread_replies" USING btree ("tenant_id");
  CREATE INDEX "thread_replies_author_key_idx" ON "cms"."thread_replies" USING btree ("author_key");
  CREATE INDEX "thread_replies_updated_at_idx" ON "cms"."thread_replies" USING btree ("updated_at");
  CREATE INDEX "thread_replies_created_at_idx" ON "cms"."thread_replies" USING btree ("created_at");
  CREATE UNIQUE INDEX "thread_votes_key_idx" ON "cms"."thread_votes" USING btree ("key");
  CREATE INDEX "thread_votes_thread_idx" ON "cms"."thread_votes" USING btree ("thread_id");
  CREATE INDEX "thread_votes_reply_idx" ON "cms"."thread_votes" USING btree ("reply_id");
  CREATE INDEX "thread_votes_tenant_idx" ON "cms"."thread_votes" USING btree ("tenant_id");
  CREATE INDEX "thread_votes_updated_at_idx" ON "cms"."thread_votes" USING btree ("updated_at");
  CREATE INDEX "thread_votes_created_at_idx" ON "cms"."thread_votes" USING btree ("created_at");
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_threads_fk" FOREIGN KEY ("threads_id") REFERENCES "cms"."threads"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_thread_replies_fk" FOREIGN KEY ("thread_replies_id") REFERENCES "cms"."thread_replies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_thread_votes_fk" FOREIGN KEY ("thread_votes_id") REFERENCES "cms"."thread_votes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_threads_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("threads_id");
  CREATE INDEX "payload_locked_documents_rels_thread_replies_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("thread_replies_id");
  CREATE INDEX "payload_locked_documents_rels_thread_votes_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("thread_votes_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."threads" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."thread_replies" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."thread_votes" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cms"."threads" CASCADE;
  DROP TABLE "cms"."thread_replies" CASCADE;
  DROP TABLE "cms"."thread_votes" CASCADE;
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_threads_fk";
  
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_thread_replies_fk";
  
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_thread_votes_fk";
  
  DROP INDEX "cms"."payload_locked_documents_rels_threads_id_idx";
  DROP INDEX "cms"."payload_locked_documents_rels_thread_replies_id_idx";
  DROP INDEX "cms"."payload_locked_documents_rels_thread_votes_id_idx";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "threads_id";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "thread_replies_id";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "thread_votes_id";
  DROP TYPE "cms"."enum_threads_status";`)
}
