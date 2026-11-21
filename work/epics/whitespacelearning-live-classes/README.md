# Epic: whitespacelearning-live-classes (LC)

**WhiteSpaceLearning ships without live teaching: the Payload LMS baseline has no sessions, rooms or recordings. This epic adds live classes as one more block in a course module. A teacher schedules the class, enrolled learners join it from the course, and when it ends the recording becomes a lesson, attendance is kept on the session, and questions asked during class become threads anchored to that moment in the recording. The design idea is to reuse instead of build: LiveKit (Apache-2.0) supplies the media server, the room UI components and recording to R2, so our code is only the glue. That glue is three functions behind a provider seam: create a room, issue a join token, and handle the end-of-class webhook.**

This epic is deferred on purpose. It starts once `whitespacelearning-lms` WS2
(media on R2) has landed, because recordings reuse that upload path. It runs
on LiveKit Cloud first, then moves to our own server (LC5) once usage
justifies one.

## Status

| Field | Value |
|-------|-------|
| Status | Draft · deferred (backlog) |
| Cluster | **LC** (LC0–LC5) |
| Owner(s) | `apps/cms` (live-session block, `/live` room, webhook route) · `infra/` (LC5 VM, DNS, TURN) |
| Builds on | `whitespacelearning-lms`: WS1 roles, WS2 R2 media, WS3 threads |
| Changes | Adds a live-session block, a join-token route, the room, a recording and attendance webhook, polls, reminders, and later our own media server. |
| Decisions locked | (1) LiveKit, not RealtimeKit, Jitsi or BigBlueButton. (2) LiveKit Cloud first, self-hosted at LC5. (3) Recordings go to our R2 via LiveKit Egress. (4) A provider seam keeps a swap to one PR. |
| Gate | LC1 is the first visible change: a Join button on a scheduled session. |
| Shipped as | |

## Read order

1. `design.md`
2. `implementation-plan.md`
3. `risks-and-open-questions.md`
4. `IMPLEMENTATION-STATUS.md`

## Milestones at a glance

| Milestone | What it lands | Done when |
|---|---|---|
| LC0 — the spec | this doc set (declared in WS-1) | on main, synced |
| LC1 — live session and join | the block, the token route, enrolment check | enrolled learner joins; others are refused |
| LC2 — the class room | `/live/[session]` built from LiveKit components in our look | room matches the design |
| LC3 — recordings and attendance | Egress to R2, webhook, recording lesson, attendance | recording plays with its class threads; attendance on the session |
| LC4 — polls and reminders | data-channel polls, notifications, home banner | poll runs; reminder arrives |
| LC5 — self-hosted media server | VM, DNS, TURN/TLS, Egress worker | a class runs on our server |
