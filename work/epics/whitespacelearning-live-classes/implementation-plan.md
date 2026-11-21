# whitespacelearning-live-classes — implementation plan

Deferred: work starts after `whitespacelearning-lms` WS2 lands. Milestones
land in order, one task per PR.

## LC0 — the spec

Declared alongside the WS epic in WS-1. Nothing else to land.

**Done when**
- `task_get whitespacelearning-live-classes` shows LC0–LC5 in backlog

## LC1 — live session and join

The `live-sessions` collection and module block, the provider seam with its
LiveKit implementation, the token route with the enrolment check, and the
three LiveKit secrets in the workspace (LiveKit Cloud project).

**Done when**
- a teacher schedules a session; an enrolled learner gets a token; a non-enrolled learner gets 403
- the seam's tests run against a fake provider

## LC2 — the class room

`/live/[session]` built on `@livekit/components-react`, styled to the design,
with the video grid, screen share, chat, raise hand and leave.

**Done when**
- a host and two learners on stage see and hear each other, share a screen and chat

## LC3 — recordings and attendance

Egress to R2 when `record` is on, the signed webhook, the recording
attached as a `media` video and shown as a lesson, and attendance written to
the session. Chat questions marked "make a thread" become threads anchored to that time in the recording.

**Done when**
- after a recorded class ends, the recording plays from R2 in the course
- the session shows minutes attended per learner, and live questions appear as markers on the recording

## LC4 — polls and reminders

Polls over LiveKit data messages with results stored on the session,
reminders 24 h and 15 min before class, and the live banner on the
learner home.

**Done when**
- a host runs a poll and sees the results; learners receive both reminders

## LC5 — self-hosted media server

A VM (Hetzner, 4 vCPU / 8 GB to start), set up with `livekit/generate`
(LiveKit, Caddy, Redis), DNS for `live.` and `turn.`, TURN over TLS on 443,
firewall ports 443/7881 TCP and the UDP media range, an Egress container,
and Prometheus alerts. The secrets are swapped from Cloud to ours.

**Done when**
- stage and prod run a class end to end on our server
- a learner behind a TCP-443-only firewall can join through TURN

## Sequencing note

LC1 → LC2 → LC3 is the minimal working product. LC4 can follow at any
time. LC5 is triggered by cost (LiveKit Cloud over about €50 a month) or by
a data-residency need, not by date. Because the code is the same on Cloud
and self-hosted, LC5 changes infrastructure and secrets only.
