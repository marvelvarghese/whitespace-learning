# whitespacelearning-lms — design

Everything new lives in `apps/cms` (Payload on Workers, OpenNext) unless a
section says otherwise. Payload collections are stored in the CMS's own
Postgres schema over Hyperdrive. Platform identity, membership, notifications
and billing stay in the baseline's Workers and are reached through the edge,
as the baseline already does.

## 1. The resources

### Reused from the baseline (unchanged)

`tenants` (academies), `courses`, `lessons`, `quizzes`, `learners`,
`enrolments`, `lesson-progress`, `quiz-attempts`, `certificates`, `media`,
`pages`, `posts`, `categories`, `users` (staff, signed in with the product's
own account through the edge).

### New or extended

```
staff-roles  (field on users, per tenant)
  tenant        rel tenants
  role          enum   admin | teacher | ta
  -- admin: everything in the tenant; teacher: courses where listed in course.teachers;
  -- ta: read courses where listed; moderate threads (verify, pin, hide) only

courses  (+ fields)
  teachers      rel users[]     who may edit and moderate
  modules       array           { title, visibleFrom, items: blocks[] }
  items blocks  lesson | quiz | file
  enrolmentMode enum  open | invite | paid
  completion    group { lessonsWatchedPct, quizzesPassed }

lessons  (+ fields)
  videoSource   enum  upload | youtube | vimeo | gdrive | url
  video         upload → media (R2)          when videoSource = upload (private by default)
  videoUrl      text                         youtube / vimeo / gdrive / direct mp4 link
  -- gdrive: a drive.google.com/file/d/<id>/… link is embedded as /preview; the file must be
  --         shared "anyone with the link". A Drive file shared only with named people cannot
  --         play for learners, so the editor warns, and private video should be uploaded instead.
  -- private: uploaded media is never public. The player gets a short-lived signed R2 URL
  --          (15 min) from GET /api/media/{id}/url after an enrolment check.
  captions      upload → media (.vtt)
  transcript    textarea (searchable)
  attachments   upload → media[]

media  (+ fields)
  kind          enum  video | document | archive | image | caption
  status        enum  uploading | ready | failed
  bytes, durationSec

threads       id thr_…
  tenant, course, author (learner | user), title, body (rich text, images)
  anchor        group { kind enum video | lesson | file | quiz | course,
                        lesson rel, media rel, atSec number,   -- video: seconds into the lesson video
                        page number,                           -- file: PDF page
                        quiz rel, question text }
  status        enum  open | closed | hidden
  closedBy      rel   learner | users   -- only the asker or course staff may close or reopen
  closedAt      date
  pinned bool, verifiedReply rel replies, score number (cached), replyCount number, lastActivityAt

replies       id rep_…
  thread, parent (optional, for one level of nesting), author, body, score, hidden bool

votes         id vot_…   (unique per person × target)
  target (thread | reply), person, value +1   -- "helpful" only; no downvotes

thread-follows                               -- notify on new replies
  thread, person

notes         id not_…   (private sticky notes)
  author, course, lesson, atSec number, text, colour enum yellow | mint | blue | lilac
  -- readable only by the author; never shown in threads

announcements id ann_…
  tenant, course (optional = academy-wide), title, body, publishAt, author

```

Every new collection carries `tenant` and Payload access rules that filter by
it. That is the baseline's multi-tenant rule, applied the same way.

## 2. The API

Payload's own REST/GraphQL API serves the collections, with access rules
enforced there. Three routes are custom (Next route handlers in `apps/cms`):

```
POST /api/uploads/multipart            start an R2 multipart upload → { uploadId, key, partUrls[] }
POST /api/uploads/multipart/complete   { uploadId, key, parts[] } → media doc (status ready)
GET  /api/threads?course=&lesson=&atFrom=&atTo=&sort=top|new|unanswered   list, anchored filters
POST /api/threads/{id}/vote · /api/replies/{id}/vote        toggle helpful (idempotent)
POST /api/threads/{id}/verify  { replyId }                  course staff only
GET  /api/media/{id}/url               enrolled learner or course staff → { url, expiresAt } (signed R2 GET, 15 min)
```

Upload URLs are presigned against the CMS's R2 bucket with the baseline's
`CLOUDFLARE_R2_TOKEN`. The browser sends the bytes straight to R2, never
through a Worker, so the Worker body limit does not apply. Files can be up
to 5 GB, the R2 multipart ceiling we set ourselves.

Errors use the baseline's `{ data, meta }` / `{ error: { code, message } }`
envelope: `upload_too_large`, `type_not_allowed`, `not_course_staff`, `not_enrolled`.

Only enrolled learners and course staff can read or post in a course's threads.

## 3. The surfaces

Learner side, at the CMS root (the baseline's `(learn)` routes):

- `/`: public landing (WS5)
- `/login`, `/register`: learner sign-in, with a "Teacher or admin" tab that goes to `/admin` (WS5)
- `/me`: the desk with today's lesson, sticky notes, courses to continue and new thread replies (WS4)
- `/courses`: enrolled courses with Continue, and the academy catalogue with Enrol (WS4)
- `/learn/[academy]/[course]/[lesson]`: player with thread markers on the timeline and Threads, Materials, Notes and Transcript tabs. "Ask at 6:12" posts a thread anchored to the current time (WS2, WS3)
- `/learn/[academy]/[course]/threads`: the course's threads, visible only to its enrolled learners and staff with Top, New, Unanswered and This lesson, plus the thread view (WS3)

Staff side, Payload admin at `/admin` ("WhiteSpace Studio"):

- Nav groups: Learning (Dashboard, Courses, Lessons, Quizzes, Threads), Content (Media, Pages, Posts, Categories), People (Learners, Staff, Enrolments, Certificates)
- Course edit: modules array with blocks, a Media tab for uploads, and a sidebar for settings (WS1, WS2)
- Threads moderation: a list of threads by course with reports, hide, lock, pin and verify (WS3)
- Dashboard: a custom view with tenant stats, approvals and R2 usage (WS1)

## 4. Events, secrets and integrations

- **Audit events:** through the baseline's events Worker. `course.published`, `staff.role_changed`, `thread.created`, `thread.verified`, `post.hidden`, `media.uploaded`.
- **Notifications:** through the notifications Worker. New reply on a thread you follow, your answer verified, announcement posted.
- **Secrets:** no new ones. The R2 token, Supabase and Cloudflare connections are the baseline's.
- **R2 bucket:** a CORS rule so the browser can PUT parts. Lives in `infra/terraform`.

## 5. Out of scope

- Paid, invite-only and locked courses, coupons and payments: the `whitespacelearning-access-payments` (AP) epic.

- **Live classes:** scheduling, the room, recordings and attendance. These are epic `whitespacelearning-live-classes` (LC), on LiveKit, after this one.
- **Video transcoding to adaptive streaming (HLS):** MP4 plays directly for now. Revisit with Cloudflare Stream if needed.
- **Assignments, submissions and grades:** dropped on purpose. Learning happens in threads and quizzes.
- **Payments for paid courses:** `enrolmentMode: paid` is stored, but checkout uses the baseline's billing later.
- **Mobile apps, SCORM/xAPI import, plagiarism checks.**
