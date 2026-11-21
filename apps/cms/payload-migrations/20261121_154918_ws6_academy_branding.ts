import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."tenants" ADD COLUMN "logo_url" varchar;
  ALTER TABLE "cms"."tenants" ADD COLUMN "accent" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."tenants" DROP COLUMN "logo_url";
  ALTER TABLE "cms"."tenants" DROP COLUMN "accent";`)
}
