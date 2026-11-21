# whitespacelearning-lms — implementation plan

Milestones land in order. Each is one or more tasks, each task one pull
request, and each PR's merge syncs the work to Orunbase. A milestone is
marked ✅ here when its "done when" list is true, and recorded in
`IMPLEMENTATION-STATUS.md`.

## WS0 — the spec ✅

This doc set and the AP and LC epics' declarations, merged to `main`. The merge
registers both epics.

**Done when**
- both epic directories are on `main`
- `task_get whitespacelearning-lms` shows WS0–WS6, and the AP and LC epics are registered in backlog, and `task_get WS-1` reads done

## WS1 — staff roles ✅

Add `staff-roles` to `users` and `teachers` to `courses`, and rewrite the
Payload access functions so a teacher only reaches their own courses and a TA
can only moderate threads. Add the custom Dashboard view (tenant stats, approvals, R2
usage). Brand the admin as "WhiteSpace Studio".

**Done when**
- an admin invites a teacher and a TA from Staff
- the teacher sees and edits only courses that list them; the TA cannot publish
- access tests in `tests/cms` cover admin, teacher, TA and learner on every collection

## WS2 — media on R2 and the course page ✅

The course page holds the lesson, its threads, materials, transcript and the learner's notes in one place (design: `design/screens/Course.dc.html`).

The middle column scrolls as one. The tabs, ask bar and filters stick to its top. A playing video that scrolls out of view moves into a mini player at the top of the notes column, and returns when the learner scrolls back up. Every ▶ time (thread, marker, note, transcript line) seeks the video there and pauses it.

Multipart upload routes, an R2 CORS rule in terraform, `media.kind` and
`media.status`, the lesson `video`, `captions` and `attachments` fields, the
course `modules` array with blocks, and the player's Materials and Transcript
tabs.

Each lesson picks its video source: an upload to R2 (private), YouTube,
Vimeo, a Google Drive link (embedded through Drive's preview player), or a
direct link. Uploaded files are private, and learners get short-lived
signed URLs only after an enrolment check.

**Done when**
- a 2 GB MP4 uploads from the course editor on stage without passing through a Worker
- a learner plays it with captions and downloads the attached PDF
- a YouTube lesson and a Google Drive lesson play in the same player; the editor warns when a Drive link is not shared
- an uploaded file's URL stops working for a non-enrolled user and after 15 minutes
- the URL-only lessons from the sample academy still play
- clicking any ▶ time seeks and pauses the video; scrolling a playing video out of view docks it beside the notes

## WS3 — threads ✅

The `threads`, `replies`, `votes` and `thread-follows` collections with
anchors: video time, lesson, file page, quiz question or the whole course.
Timeline markers in the player, "Ask at this moment", the course feed (Top,
New, Unanswered, This lesson), helpful votes, teacher-verified answers, pin,
lock and hide, and notifications for followed threads. Plus a moderation
view in the studio.

**Done when**
- a learner posts a question at 6:12; it shows as a marker on the timeline, and clicking it seeks the video
- others reply and mark replies helpful; Top sorts by helpful score
- a teacher verifies a reply and it shows first, badged; a hidden post disappears for learners
- the student who asked, or a course teacher, can close and reopen a thread; nobody else can
- Open is the default view; closed threads stay searchable under Closed
- a non-enrolled user cannot read or post

## WS4 — notes ✅

Private sticky notes (`notes` collection). A note quotes where it came from: a video moment, a thread, a file page, a lesson or quiz, or a whole course. Notes are taken on the course page ("+ Note at 6:12", "Save to my notes" on a thread). The Notes page (`/notes`) shows them all, filtered by course, pinned or tag, and grouped by course, lesson or source (design: `design/screens/Notes.dc.html`).

**Done when**
- a note added at 6:12 is private to its author and shows on the course page and on /notes
- "Save to my notes" on a thread creates a note quoting the thread
- clicking a note's quote opens the course page at that moment
- filters (course, pinned, tag) and group-by (course, lesson, source) work for a sample learner

## WS5 — courses and the desk ✅

The Courses page (`/courses`) lists every course in the academy: All / Enrolled / Not enrolled, a subject filter, and enrolled courses first with progress, next lesson and new thread activity. Free courses have Enrol. Paid, invite-only and locked courses come in the `whitespacelearning-access-payments` (AP) epic.

The desk (`/me`) shows today's lesson, recent notes, courses to continue and new replies in course threads.

**Done when**
- a learner enrols in a free course from /courses and it appears under Enrolled with Continue
- the desk shows real enrolments, notes and followed threads for a sample learner

## WS6 — public site and sign-in ✅

One header everywhere: the WhiteSpaceLearning wordmark (Bricolage Grotesque 800), the learner nav (Desk · Courses · Notes), search and the account. The studio uses the same header height and keeps it fixed while the page scrolls.

The landing page at `/`, learner sign-in and registration, a staff tab that
hands off to `/admin`, and academy branding (name, logo, accent colour) on the
tenant.

**Done when**
- stage and prod landing and sign-in match the design canvas
- a second academy shows its own name and logo on its sign-in page

## Sequencing note

**Build order, one milestone at a time:** WS1 → WS2 → WS3 → WS4 → WS5 → WS6.

- WS1 comes first because every later access rule depends on it.
- WS2 and WS3 are the product: watching a lesson and asking the class about a moment.
- WS4 and WS5 make it a daily habit.
- WS6 is the public face, and it can ship last because sign-in already works in the baseline.

**After WS:** payments and locked courses follow in the AP epic. Live classes follow in the LC epic, which can start any time after WS2.
