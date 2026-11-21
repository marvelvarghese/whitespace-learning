import type { MigrationManifest } from "./types.js";

export const manifest: MigrationManifest = {
  version: 1,
  migrations: [
    {
      id: "000_control_baseline",
      context: "control",
      path: "000_control/up.sql",
      checksum:
        "2a5d7f30684c99e3ff441ca8a2c38038dedd1bab4db4a40e92cd36bb22be297f",
      description:
        "Baseline control migration — creates the migration tracking schema",
    },
    {
      id: "010_identity_core",
      context: "identity",
      path: "010_identity_core/up.sql",
      checksum:
        "f8db63c83e2b1b29e6d0b9b133a7db490e2adcfdf26bfc6ce55c63c8a629075d",
      description:
        "Identity persistence foundation — users, auth identities, login challenges, sessions",
    },
    {
      id: "020_membership_core",
      context: "membership",
      path: "020_membership_core/up.sql",
      checksum:
        "50da482998db74431866aa5285737026239a28618017019320ee7bb20e49381d",
      description:
        "Membership persistence foundation — organizations, members, invitations, role assignments",
    },
    {
      id: "030_events_audit_core",
      context: "events",
      path: "030_events_audit_core/up.sql",
      checksum:
        "388aa634380200595ff3a3d15c638e696bf9b93e46330327e84ef10cec8a3f58",
      description:
        "Events/audit persistence foundation — canonical event log and audit entry projections",
    },
    {
      id: "040_projects_core",
      context: "projects",
      path: "040_projects_core/up.sql",
      checksum:
        "d7cb842130856986157629965fd9afba6b36e737e73b125884b64976d2f8b7f6",
      description:
        "Projects persistence foundation — projects and environments tables with tenant isolation",
    },
    {
      id: "050_identity_security_events",
      context: "identity",
      path: "050_identity_security_events/up.sql",
      checksum:
        "a1bb9f50075ea93e389feb7c7282bdbd5b5ebf6671f789b0f7a707110ae74ca2",
      description:
        "Identity-owned security-event source facts — pre-organization user activity log",
    },
    {
      id: "060_identity_api_keys",
      context: "identity",
      path: "060_identity_api_keys/up.sql",
      checksum:
        "834e71e40f729cdf1cd4db32a4071b62c09fd63c9ea4bbf0c035c15c94ff99a1",
      description:
        "Identity-owned service principals and API keys — org-bound automation actors and credential persistence",
    },
    {
      id: "070_config_settings_flags",
      context: "config",
      path: "070_config_settings_flags/up.sql",
      checksum:
        "be2b60f0ddb6f342a8c9038db602e142a34d36ffa7f7a17f4d218231087d6562",
      description:
        "Config persistence foundation — scoped settings, feature flags, and secret metadata",
    },
    {
      id: "080_webhooks_core",
      context: "webhooks",
      path: "080_webhooks_core/up.sql",
      checksum:
        "bfffc592f82028dd06865833bfd5e8124dbfe51e2e02aecccea4b14b42e9f2a6",
      description:
        "Webhook persistence foundation — endpoints, subscriptions, and delivery attempts",
    },
    {
      id: "090_webhooks_delivery",
      context: "webhooks",
      path: "090_webhooks_delivery/up.sql",
      checksum:
        "a881356b376afd2cccbf326a9bfb7e393e073cd88b3923a38d34907457c39021",
      description:
        "Webhook delivery runtime — fixes event_id type, adds dispatch cursor and delivery indexes",
    },
    {
      id: "100_metering_foundation",
      context: "metering",
      path: "100_metering_foundation/up.sql",
      checksum:
        "d02693e6ec3d76193d58b9038a211c877adbf1c141e4f40d9ca8bb7a78c90930",
      description:
        "Metering persistence foundation — usage records, rollups, quota definitions, and quota violations",
    },
    {
      id: "110_billing_foundation",
      context: "billing",
      path: "110_billing_foundation/up.sql",
      checksum:
        "980564a806e89c0039f012f7c0ec49267920aea549b394c5af3712722e4b9f8f",
      description:
        "Billing persistence foundation — provider-neutral plans, billing customers, subscriptions, invoices, and entitlements",
    },
    {
      id: "120_notifications_core",
      context: "notifications",
      path: "120_notifications_core/up.sql",
      checksum:
        "868cc1092b4b385b6ed3d203efe5302191865131bb98d0e9f5fe5ad6d16f01bb",
      description:
        "Notifications persistence foundation — preferences, notifications, attempts, suppressions",
    },
    {
      id: "130_webhook_secret_rotation_grace",
      context: "webhooks",
      path: "130_webhook_secret_rotation_grace/up.sql",
      checksum:
        "4c5474e7b5ca228adc18ca09b7cd2387938efab8f1e55b675fd4aee6e3ec4e5a",
      description:
        "Dual-secret rotation window — adds previous_secret_{ciphertext,version,expires_at} for grace-period delivery signing",
    },
    {
      id: "140_support_action_records",
      context: "support",
      path: "140_support_action_records/up.sql",
      checksum:
        "50262de186b5ec91797e25532b56cf69028f3975dcc58751c07de6ef1517f190",
      description:
        "Support persistence foundation — append-only audited support-action ledger owned by the admin-support worker",
    },
    {
      id: "150_entitlement_decision_observations",
      context: "billing",
      path: "150_entitlement_decision_observations/up.sql",
      checksum:
        "ba7a1a00ad723752e1bdedc8bcd47c210b24ae18bd3245cb71af84432aefa7f8",
      description:
        "Entitlement-decision observability — append-only, counts-only observation table (org × entitlement key × outcome) owned by the billing context",
    },
    {
      id: "160_identity_user_last_org",
      context: "identity",
      path: "160_identity_user_last_org/up.sql",
      checksum:
        "d102ce426114b032407f6e03ee2e02de65ccb25e4f42df25b340e5a641829dc6",
      description:
        "Per-user last-viewed organization preference (nullable slug hint on identity.users) backing the console's cross-device default landing",
    },
    {
      id: "170_membership_org_parent",
      context: "membership",
      path: "170_membership_org_parent/up.sql",
      checksum:
        "8af612994d6ad4f76e416ec034cdcfc9e2e416bed04c4fde405481627b4093b2",
      description:
        "Optional parent-organization pointer (nullable parent_org_id on membership.organizations) — the dormant seam for the saas-multi-org-billing epic; NULL = standalone, no behavior change",
    },
    {
      id: "180_integrations_foundation",
      context: "integrations",
      path: "180_integrations_foundation/up.sql",
      checksum:
        "e86ac972013587fcd3b04be5c1daa1306a456990ebbb9d30e9b5d79770772497",
      description:
        "Integrations persistence foundation (IG0, dormant) — provider-agnostic connections, GitHub installation facts, repo links with branch→environment maps, the durable inbound-delivery inbox, and the encrypted installation-token cache",
    },
    {
      id: "190_integrations_delivery_attribution",
      context: "integrations",
      path: "190_integrations_delivery_attribution/up.sql",
      checksum:
        "535487194c9c4a129e013282a5f51a5c3e6e2afb3f15c5a0b5f1028e0c5af73f",
      description:
        "Connection pointer on the inbound-delivery inbox (nullable connection_id + partial index) — lets the per-connection delivery log scope precisely; attributed by the IG2 cron drain",
    },
    {
      id: "200_cms_payload_core",
      context: "cms",
      path: "200_cms_payload_core/up.sql",
      checksum:
        "5fe6d89c4333fd286679af0372c96643d9afff111f10240b10bd130c95ef82fe",
      description:
        "Payload CMS schema (the whitespace-learning-payload-cms layer, ported by whitespace-learning-lms LMS1) — schema cms with staff users and sessions, pages and posts with drafts and versions, categories, and Payload's lock, preference and migration tables; generated from apps/cms/payload-migrations by scripts/payload-migration-to-sql.mjs",
    },
    {
      id: "300_lms_course_model",
      context: "cms",
      path: "300_lms_course_model/up.sql",
      checksum:
        "5731fd3bdbd66c1b4ac70390b7b741b4531db3e016d0dc4c4d56660bb095d8ab",
      description:
        "LMS course model (whitespace-learning-lms LMS2) — academies (tenants), courses with drafts and versions, lessons, quizzes with questions and options, the instructor role and users' academies; generated from apps/cms/payload-migrations by scripts/payload-migration-to-sql.mjs",
    },
    {
      id: "301_lms_sample_academy",
      context: "cms",
      path: "301_lms_sample_academy/up.sql",
      checksum:
        "dc0f801648d6bf77d686ab1cdaee95818d6724f0e401db00a9ebf8644f39c2bc",
      description:
        "The sample academy (LMS2) — Demo Academy with one published course, Getting started: three lessons and a three-question quiz; hand-written, fixed ids, ON CONFLICT DO NOTHING",
    },
    {
      id: "310_lms_learner_records",
      context: "cms",
      path: "310_lms_learner_records/up.sql",
      checksum:
        "d020e392da6f1d5f3d0364fa76e1c3c560528c7c8fc37070596ec6be49cceac1",
      description:
        "LMS learner records (whitespace-learning-lms LMS3) — learners (auth) and their sessions, enrolments, lesson progress, quiz attempts and certificates, with unique (learner, course) enrolments and certificates, unique (learner, lesson) progress and unique serials; generated from apps/cms/payload-migrations",
    },
    {
      id: "320_cms_whitespace_learning_identity",
      context: "cms",
      path: "320_cms_whitespace_learning_identity/up.sql",
      checksum:
        "c7f5a2998d103b6d9103f68120c9fcad469eac9b0010ec95336e76b02d905fc6",
      description:
        "CMS staff sign in with Whitespace Learning (whitespace-learning-console LX1) — users gain whitespace_learning_user_id (unique, the link to identity.users) and role becomes optional with no default (no role means pending); learners are unchanged; generated from apps/cms/payload-migrations",
    },
    {
      id: "330_cms_media",
      context: "cms",
      path: "330_cms_media/up.sql",
      checksum:
        "980eb2d3431d1afef78a6e1e5ece6b244b11b7e6240c388bcc409e95b337957c",
      description:
        "CMS media (the whitespace-learning-payload-cms layer's PC4, ported by whitespace-learning-lms LMS6) — the media upload collection with alt text and an optional academy (tenants), its unique filename, and the lock table's media column; files themselves live in R2; generated from apps/cms/payload-migrations",
    },
    {
      id: "340_cms_staff_roles",
      context: "cms",
      path: "340_cms_staff_roles/up.sql",
      checksum:
        "d5aafb513629dafa6ea8b108887a487cea3d1f732918d473874bd31452800c3a",
      description:
        "CMS staff roles (whitespacelearning-lms WS1) — the teaching-assistant role on users, and the courses ↔ users relationship table behind courses.teachers (and its versions twin); generated from apps/cms/payload-migrations",
    },
    {
      id: "350_cms_lesson_files",
      context: "cms",
      path: "350_cms_lesson_files/up.sql",
      checksum:
        "23e2e3525bbd75920fd3cb84fd0a073bf4e7145a864656186ca68c23273a93dd",
      description:
        "CMS course files and lesson video sources (whitespacelearning-lms WS2) — the private lesson_files collection (bytes on R2, signed links), lessons.video_source and video_file_id, lessons_rels for materials, lessons_transcript, and the lock table's lesson_files column; generated from apps/cms/payload-migrations",
    },
    {
      id: "360_cms_threads",
      context: "cms",
      path: "360_cms_threads/up.sql",
      checksum:
        "8aad07de61870f80e15f342aef7560f44bc3b07a7d9f9a72a9b5944b4cdcb5ec",
      description:
        "CMS course threads (whitespacelearning-lms WS3) — threads anchored to a course, lesson or video moment with open/closed/hidden status, thread_replies with helpful scores and teacher-verified answers, thread_votes (one per voter and post), and the lock table's columns; generated from apps/cms/payload-migrations",
    },
    {
      id: "370_cms_notes",
      context: "cms",
      path: "370_cms_notes/up.sql",
      checksum:
        "50b34c9b3a379901350e536081ad01057e005399e2561cf682a8b25c3e748a08",
      description:
        "CMS private notes (whitespacelearning-lms WS4) — a learner's sticky notes with colour, pin, tags and the source they quote (a video moment, a thread, a course file, a lesson or a course), and the lock table's notes column; generated from apps/cms/payload-migrations",
    },
    {
      id: "380_cms_academy_branding",
      context: "cms",
      path: "380_cms_academy_branding/up.sql",
      checksum:
        "9e157fd288af6c983c0e3783d3acd9e3e72831527e689e3c1a0b1fb9fb720bc4",
      description:
        "CMS academy branding (whitespacelearning-lms WS6) — an academy's logo URL and accent colour, shown on its sign-in and sign-up pages; generated from apps/cms/payload-migrations",
    },
    {
      id: "390_cms_course_access",
      context: "cms",
      path: "390_cms_course_access/up.sql",
      checksum:
        "f42d70f24cf20744ef5937599dd1b244801f6a3b3d49a945fa355017c21a5f91",
      description:
        "CMS course access and locks (whitespacelearning-access-payments AP1) — courses' access mode, opening date, enrolment deadline, prerequisite, lesson order and access period; learners' group; access_grants (a person or a group, revocable, with an end) and access_requests (pending, approved, declined); generated from apps/cms/payload-migrations",
    },
  ],
};
