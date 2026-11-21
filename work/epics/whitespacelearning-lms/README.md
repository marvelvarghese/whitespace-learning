# Epic: whitespacelearning-lms (WS)

**The Multi-tenant LMS baseline gives us academies, courses, lessons, quizzes, learners, progress and certificates on Payload CMS. It still lacks what a school needs to run day to day: staff roles below "admin", real video and file uploads (lessons only take a pasted URL today), a way for learners to learn from each other, and a learner home that says what to do next. The heart of the product is **threads**: Reddit-style discussions anchored to a moment in a video or a part of the course, with helpful votes and teacher-verified answers. There are no assignments or grades. This epic adds those four things, plus a public landing page and sign-in, all inside the baseline's Payload app. The design idea is to reuse instead of rebuild: Payload is the content studio for every staff seat, so new features are Payload collections, fields and admin views, not a second console.**

It is for three seats. **Admins** run an academy: people, roles, categories, approvals and billing. **Teachers** build courses from videos, files and quizzes, and verify the best answers in threads. **Learners** follow courses, ask at the exact moment they got stuck, and answer each other. When it ships, a school can move a term of teaching onto WhiteSpaceLearning without any live video. Live classes come next, in the separate `whitespacelearning-live-classes` (LC) epic.

## Status

| Field | Value |
|-------|-------|
| Status | ✅ Shipped |
| Cluster | **WS** (WS0–WS6) |
| Owner(s) | `apps/cms` (Payload collections, admin views, learner routes) · `packages/db` (migrations for non-Payload records) · `infra/terraform` (R2 bucket and CORS) |
| Builds on | `multi-tenant-saas-2 baseline-v2` (Multi-tenant LMS): Payload CMS on Workers, Tenants/Courses/Lessons/Quizzes/Learners, enrolments, progress, certificates, media on R2, the twelve-Worker fleet for identity, membership, notifications and billing |
| Changes | Adds staff roles, R2 uploads, anchored threads, learner home, landing and sign-in. The baseline's Workers, billing and deploy pipeline are untouched. |
| Decisions locked | (1) Baseline is the Payload LMS (`multi-tenant-saas-2`), not cirrus or lumen. (2) Video and files live on Cloudflare R2, never Supabase Storage. (3) Payload's admin at `/admin` is the one staff surface, branded "WhiteSpaceLearning Studio". (4) Live classes are out of this epic: LC epic, LiveKit, later. (5) No assignments or grades: learning is collaborative, through threads. Quizzes and certificates from the baseline stay. |
| Gate | WS1 is mostly invisible (roles and access rules). WS2 is the first change a teacher sees. |
| Shipped as | PRs #8–#14 on marvelvarghese/whitespace-learning, live on stage and prod (`whitespace-learning-cms-{stage,prod}.cookpool.workers.dev`). |

## Read order

1. `design.md`: the resources, routes, surfaces, and what is out of scope
2. `implementation-plan.md`: the milestones and what "done" means for each
3. `risks-and-open-questions.md`: what could go wrong and what was decided
4. `IMPLEMENTATION-STATUS.md`: what actually shipped, kept separate from intent

Design canvas: https://claude.ai/artifact/TLpoDXSgjUMQdce9NF2uh4

## Milestones at a glance (build order)

| Milestone | What it lands | Done when |
|---|---|---|
| WS0 — the spec | this doc set, plus the AP and LC epics in backlog | merged; the epics, milestones and tasks appear in Orunbase |
| WS1 — staff roles | Staff collection, course teachers, Payload access rules | a teacher edits only their courses; a TA moderates threads but cannot publish |
| WS2 — media on R2 and the course page | R2 multipart uploads, video sources, the course page (outline, player, tabs, notes column), seek-on-click, docking mini player | a 2 GB video uploads and plays; ▶ times seek; the video docks when scrolled away |
| WS3 — threads | threads, replies, helpful votes, anchors, verified answers, open/closed, moderation | a question at 6:12 shows on the timeline and is closed by its asker |
| WS4 — notes | notes collection with quotes, the Notes page | a note quotes a moment and opens back at it |
| WS5 — courses and the desk | Courses catalogue (free enrol), the desk | a learner enrols, continues and sees replies |
| WS6 — public site and sign-in | one header and wordmark, landing, sign-in, academy branding | stage and prod match the design |

Design snapshot: `design/` (screens exported from the canvas, and which milestone each one belongs to).

Later epics:
- `whitespacelearning-access-payments` (AP): locked, invite-only and paid courses, Razorpay.
- `whitespacelearning-live-classes` (LC): LiveKit live classes.
