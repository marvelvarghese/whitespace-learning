# whitespacelearning-lms — risks and open questions

Each entry has a letter, a title and a state. **RISK** is open and has a
mitigation. **RESOLVED** is decided. **ACCEPTED** is a cost we carry
knowingly. **SETTLED** is decided for now and revisited on a stated cadence.

## WS-A — Which baseline (RESOLVED)

The options were cirrus (Cloudflare only), lumen (Cloudflare + Supabase),
lumen-payload (generic Payload CMS) and multi-tenant-saas-2 (the Payload
LMS). We chose **multi-tenant-saas-2**, because it already ships academies,
courses, lessons, quizzes, learners, progress and certificates, and Payload
gives teachers and admins a content studio for free. The cost is that it
needs a Supabase connection as well as Cloudflare.

## WS-B — Where video and files live (RESOLVED)

The Supabase Storage free plan is 1 GB with a 50 MB file cap, and egress is
billed per GB, so it cannot hold lecture video. We chose **Cloudflare R2**:
10 GB free, then about $0.015 per GB a month, and no egress fees. It is
already the baseline's media bucket.

## WS-C — Live classes (RESOLVED, deferred)

Live classes are not in this epic. They move to `whitespacelearning-live-classes`
(LC), built on **LiveKit**: LiveKit Cloud first, then self-hosted on a VM once
usage grows. We looked at Cloudflare RealtimeKit (still in beta, and it ties
us to Cloudflare), Jitsi (weak fit with our design) and BigBlueButton (heavy
to run). The design canvas no longer shows live classes.

## WS-D — Large uploads through Workers (RISK, mitigated)

Worker request bodies are capped, so a 2 GB video cannot go through the CMS.
The mitigation is presigned R2 multipart uploads straight from the browser,
with the Worker only signing and completing them. Proven in WS2's done-when.

## WS-E — No adaptive streaming (ACCEPTED)

MP4 served from R2 plays everywhere, but it does not adapt to slow
connections. We accept that for the first release. If learners on mobile
data complain, Cloudflare Stream or an HLS job is a later task.

## WS-F — Payload access rules are the security boundary (RISK, mitigated)

A missed tenant or teacher filter would leak one academy's courses or threads
to another. The mitigation is one shared access helper used by every
collection, plus a test matrix in `tests/cms` covering role × collection ×
operation, which runs in CI on every PR.

## WS-G — No assignments or grades (RESOLVED)

The owner chose collaborative learning over Moodle-style grading. Threads
anchored to the moment someone got stuck are the core, with quizzes and
certificates for self-checks. The cost: schools that need graded
coursework won't fit yet. A later epic can add assignments without
changing threads.

## WS-H — Threads turning noisy or unkind (RISK, mitigated)

The mitigations: "helpful" votes only (no downvotes or karma pile-ons),
teacher-verified answers ranked first, hide, lock and pin for course staff,
learner reports, and threads limited to enrolled people. Votes are
one per person per post, enforced by a unique index.

## WS-I — Anchors drift when a video is replaced (ACCEPTED)

A thread at 6:12 points at the old cut when a teacher replaces the video.
Threads keep their timestamp and show "from an earlier version" when the
media id changes. Re-timing them is out of scope.
