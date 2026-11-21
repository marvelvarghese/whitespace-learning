# whitespacelearning-live-classes — design

## 1. The resource

```
live-sessions   id liv_…   (Payload collection; also a course-module block "live")
  tenant        rel tenants
  course        rel courses
  host          rel users            a teacher on the course
  title         text
  startsAt      date
  durationMin   number
  record        bool                 default true
  room          text                 provider room name, set on first join (liv_… is reused)
  status        enum  scheduled | live | ended | canceled
  recording     rel media            set by the webhook; media.kind = video
  attendance    array { learner rel, joinedAt, leftAt, seconds }
```

## 2. The API

```
POST /api/live/{session}/token     → { url, token }   enrolled learner, course staff; 403 not_enrolled
POST /api/live/webhook             LiveKit webhook (signed); room_finished, participant_left, egress_ended
```

The provider seam is `apps/cms/src/lms/live/provider.ts`, with three
functions: `createRoom(session)`, `joinToken(session, person, role)` and
`verifyWebhook(req)`. The only implementation is `livekit.ts`, using
`livekit-server-sdk`, which runs on Workers. Hosts get publish and
room-admin rights. Learners get publish rights (they start muted) and data
rights for chat and raised hands.

## 3. The surfaces

- **Course edit (Payload):** a "Live session" block in modules, with schedule and record settings.
- **Course outline and player:** the session appears with a Join button from 10 minutes before it starts.
- **`/live/[session]`:** the room, built from `@livekit/components-react` and styled to the canvas, with the video grid, screen share, chat, raise hand and leave.
- **Learner home:** the "Live in N min" banner (LC4).
- **Threads:** live questions become threads anchored to the recording (LC3).

## 4. Events, secrets and integrations

- **Secrets:** `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` as Orunbase workspace secrets, brokered to the CMS. Never in the repo.
- **Egress:** room-composite recording to R2, using LiveKit's S3-compatible output and a dedicated R2 token scoped to a `recordings/` prefix.
- **Events:** `live.started`, `live.ended`, `live.recording_ready`. Notifications 24 h and 15 min before a class.

## 5. Out of scope

- **Breakout rooms.**
- **A whiteboard:** screen share covers it for now. Excalidraw (MIT) is the candidate later; tldraw is avoided because of its production licence.
- **Dial-in by phone.**
- **Streaming to YouTube.**
- **Transcription:** a later task, possibly using Workers AI.
