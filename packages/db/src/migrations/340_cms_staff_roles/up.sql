-- Generated from apps/cms/payload-migrations/20261121_144842_ws1_staff_roles.ts
-- by apps/cms/scripts/payload-migration-to-sql.mjs. Do not edit by hand:
-- change the collection, run `payload migrate:create`, and convert again.

CREATE SCHEMA IF NOT EXISTS cms;
ALTER TYPE "cms"."enum_users_role" ADD VALUE IF NOT EXISTS 'ta';
CREATE TABLE IF NOT EXISTS "cms"."courses_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" uuid
  );
CREATE TABLE IF NOT EXISTS "cms"."_courses_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" uuid
  );
DO $$ BEGIN
  ALTER TABLE "cms"."courses_rels" ADD CONSTRAINT "courses_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."courses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."courses_rels" ADD CONSTRAINT "courses_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "cms"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."_courses_v_rels" ADD CONSTRAINT "_courses_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."_courses_v"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "cms"."_courses_v_rels" ADD CONSTRAINT "_courses_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "cms"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "courses_rels_order_idx" ON "cms"."courses_rels" USING btree ("order");
CREATE INDEX IF NOT EXISTS "courses_rels_parent_idx" ON "cms"."courses_rels" USING btree ("parent_id");
CREATE INDEX IF NOT EXISTS "courses_rels_path_idx" ON "cms"."courses_rels" USING btree ("path");
CREATE INDEX IF NOT EXISTS "courses_rels_users_id_idx" ON "cms"."courses_rels" USING btree ("users_id");
CREATE INDEX IF NOT EXISTS "_courses_v_rels_order_idx" ON "cms"."_courses_v_rels" USING btree ("order");
CREATE INDEX IF NOT EXISTS "_courses_v_rels_parent_idx" ON "cms"."_courses_v_rels" USING btree ("parent_id");
CREATE INDEX IF NOT EXISTS "_courses_v_rels_path_idx" ON "cms"."_courses_v_rels" USING btree ("path");
CREATE INDEX IF NOT EXISTS "_courses_v_rels_users_id_idx" ON "cms"."_courses_v_rels" USING btree ("users_id");
