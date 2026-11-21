-- Generated from apps/cms/payload-migrations/20261121_154918_ws6_academy_branding.ts
-- by apps/cms/scripts/payload-migration-to-sql.mjs. Do not edit by hand:
-- change the collection, run `payload migrate:create`, and convert again.

CREATE SCHEMA IF NOT EXISTS cms;
ALTER TABLE "cms"."tenants" ADD COLUMN IF NOT EXISTS "logo_url" varchar;
ALTER TABLE "cms"."tenants" ADD COLUMN IF NOT EXISTS "accent" varchar;
