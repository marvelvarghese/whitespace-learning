# whitespacelearning-lms (WS) — Implementation status

As-built ≠ intent. This file records what actually shipped, and every place
the code departed from `design.md`.

| Milestone | State | PR |
|---|---|---|
| WS0 — the spec | ✅ shipped | [#8](https://github.com/marvelvarghese/whitespace-learning/pull/8) |
| WS1 — staff roles | ✅ shipped | [#9](https://github.com/marvelvarghese/whitespace-learning/pull/9) |
| WS2 — media on R2 and the course page | ✅ shipped | [#10](https://github.com/marvelvarghese/whitespace-learning/pull/10) |
| WS3 — threads | ✅ shipped | [#11](https://github.com/marvelvarghese/whitespace-learning/pull/11) |
| WS4 — notes | ✅ shipped | [#12](https://github.com/marvelvarghese/whitespace-learning/pull/12) |
| WS5 — courses and the desk | ✅ shipped | [#13](https://github.com/marvelvarghese/whitespace-learning/pull/13) |
| WS6 — public site and sign-in | ✅ shipped | [#14](https://github.com/marvelvarghese/whitespace-learning/pull/14), WS-8 (smoke fix) |

## Departures from the design

**WS0:** this `orun` version has no `work sync`. The epics, milestones and tasks were created with the Orunbase MCP tools, not by the merge.

**WS1:**
- **Teacher role value:** the teacher role keeps the baseline's `instructor` value (labelled "Teacher"), so existing accounts and JWTs keep working. The new role is `ta`.
- **Who may edit:** `courses.teachers` (has-many) now decides who may edit a course and its lessons and quizzes. `courses.instructor` stays, as "Lead teacher" shown to learners.
- **Moved to later milestones:** the studio Dashboard view and the "Studio" branding move to WS6 (one header everywhere). TA thread moderation lands with threads in WS3. WS1 gives TAs read access to their academies' courses and lesson bodies, and no write access.

**WS2:**
- **Uploads go through the CMS Worker.** A 2 GB file uploads in 16 MiB parts through `/api/lesson-files/<id>/upload/*` to R2 multipart; the design said straight to R2. Presigning straight-to-R2 uploads needs an R2 S3 access key, and the workspace only brokers an R2 API token. One part at a time stays inside a Worker's memory and request limits.
- **Signed links come from the server.** Files are private by having no public URL. The course page signs `/api/lesson-files/<id>/raw?exp&sig` links (HMAC with the Payload secret, 15 minutes) when it renders, rather than the browser fetching `/link`. `/link` still exists for other callers.
- **Google Drive can't be seeked.** Drive's preview player has no API, so Drive lessons show their transcript times without the ▶ jump.
- **What the right column holds.** It carries only the docked player for now. Notes arrive in WS4 and threads (with their timeline markers) in WS3.
- **Tabs.** The course page tabs are Lesson · Materials · Transcript. Threads joins them in WS3.
- **Visual check.** Checked locally in the browser against the sample academy: seeking on a YouTube lesson, docking when it scrolls out of view while playing, and returning on scroll-up. The studio uploader needs the R2 binding, so it is covered by endpoint tests with a fake bucket rather than run locally.

**WS3:**
- **Anchors.** A thread anchors to a course, a lesson, or a moment (seconds) in a lesson's video. Anchors to a file page or a quiz question are left for later.
- **Posting.** Learners and staff post through `/api/lms/threads*`, and the collections refuse direct writes. Teachers and TAs can still moderate (status, hide) in the studio.
- **Thread follows.** Notifications for followed threads aren't built yet. The desk's "new in your course threads" (WS5) reads recent activity instead.
- **Answer order.** "Top" sorting is shown as the order within a thread: verified first, then most helpful. The list itself is newest activity first.
- **Visual check.** Checked locally: a learner asked, replied, closed, and found the thread under Closed. The markers show once the player reports its duration.

**WS4:**
- **Through the REST API.** Notes use Payload's own REST API (`/api/notes`) with owner-only access and a hook that pins the learner and academy. They don't go through a separate service, and nobody else, admins included, can read a note through the API.
- **Where notes are taken.** From the course page: "+ Note at m:ss" quotes the video moment, "Save to my notes" on a thread quotes the thread, and a free note can be written on /notes. Quoting a file page from inside a PDF isn't built; a note can carry `file`, but no screen sets it yet.
- **Narrow screens.** The notes column shows on wide screens (≥1100px) beside the lesson. On narrow screens, notes are reached from /notes.
- **Visual check.** Checked locally: a note taken at 1:05 shows in the right column with ▶ 1:05, and on /notes grouped under its course with its source.

**WS5:**
- **Routes.** `/courses` is the catalogue, and `/me` is the desk (nav label "Desk"). `/` keeps the baseline's per-academy listing until WS6 makes it the landing page.
- **Filters.** The catalogue filters by All / Enrolled / Not enrolled, by academy, and by search. The design's subject filter becomes the academy filter, because courses have no subject field.
- **"New in threads".** This counts other people's threads in the course updated in the last 7 days.
- **The desk board.** "On the board today" shows the next lesson of the most recently enrolled course that still has one.
- **Visual check.** Checked locally with the sample academy: the catalogue with enrolled-first and Start, and the desk with the board, continue list, threads and notes.

**WS6:**
- **One wordmark.** `components/brand/Wordmark.tsx` serves the learner header and the studio's Logo and Icon. Fonts load from Google Fonts.
- **Staff sign-in.** The "Teacher or admin" tab sends staff to `/admin`, which signs them in with their WhiteSpaceLearning account (the baseline's staff SSO). Staff don't enter a password on the learner page.
- **Academy branding.** `?academy=<slug>` brands sign-in and sign-up with the academy's name, an https logo and a hex accent (new `tenants.logoUrl` and `tenants.accent`, migration 380).
- **The product's name.** It is WhiteSpaceLearning in user-facing text. The repository and deploy names stay `whitespace-learning`.
- **The studio.** Its dashboard and course editor stay Payload's own screens with the new brand. Payments and access requests are in the AP epic.
- **Visual check.** Checked locally: the header (signed in and signed out), the landing page, and a branded sign-in with the academy's accent.
- **Smoke check fix (WS-8).** After #14, the CMS smoke check still looked for the catalogue at `/`. It now checks the landing page at `/` and the catalogue at `/courses`.
- **UI polish (WS-9).**
  - **Header.** The nav is a centred pill; the brand sits on the left, and search, theme and account on the right. On phones the nav takes its own row and the header search hides, because /courses has its own search.
  - **Search.** The header search suggests published courses and lessons by title through public `/api/lms/search`, which never returns hidden courses. "/" focuses it, arrow keys move through the suggestions, and Enter opens /courses.
  - **Theme.** Light, Dark or System, saved in a `ws-theme` cookie that the layout reads on the server, so the page never flashes the wrong theme.
  - **Breadcrumbs.** One `Breadcrumbs` component on the course, lesson, quiz, academy, notes and courses pages.
- **Design system (WS-10).** `apps/cms/src/components/ui/` holds the shared parts, and its README is the reference for new UI:
  - **Styles:** `ui.css` (tokens, buttons, fields, chips, avatar, popover, menu, dialog).
  - **Components:** `Popover`, the `Menu` parts, `Dialog`, and `useConfirm` (with `ConfirmProvider` in the layout).
  - **Where they're used:** the profile menu, with the theme in it, is a Menu. Note tags and delete, and hiding a thread or reply, use Dialog. The learner app has no `window.prompt` or `window.confirm` left.
  - **Not migrated yet:** the studio's own `ConfirmSubmit` stays on Payload's admin styles.
