# whitespacelearning-live-classes — risks and open questions

## LC-A — Which video provider (RESOLVED)

The options were LiveKit, Cloudflare RealtimeKit, Jitsi, BigBlueButton and
raw Cloudflare Realtime. We chose **LiveKit**. It is Apache-2.0, it has
React room components and Egress to S3-compatible storage (R2), and it runs
on LiveKit Cloud or on our own server with the same code. RealtimeKit fits
our stack but is in beta and only runs on Cloudflare. Jitsi does not match
our design. BigBlueButton is heavy to run. Raw Realtime would mean
rebuilding the room ourselves.

## LC-B — Lock-in to one provider (RISK, mitigated)

The mitigation is the provider seam: three functions, one file per
provider. Swapping to RealtimeKit or anything else is one PR plus the
secrets.

## LC-C — Running our own media server (ACCEPTED, from LC5)

Orunbase deploys Cloudflare and Supabase, not VMs, so the LC5 server sits
outside the stage→prod pipeline until a terraform component exists for it.
We carry that operational load knowingly: patching, monitoring and being
on-call during class hours. Until then, LiveKit Cloud carries it.

## LC-D — Bandwidth cost (SETTLED, review monthly once live)

A 40-learner class uses about 27 GB per hour of egress. On Hetzner that is
inside the included 20 TB. On hyperscaler VMs it would be about $2.40 per
class-hour, so we avoid them.

## LC-E — School firewalls (RISK, mitigated)

UDP is often blocked. The mitigation is TURN over TLS on 443, which is
included in LiveKit Cloud and required in LC5's done-when.
