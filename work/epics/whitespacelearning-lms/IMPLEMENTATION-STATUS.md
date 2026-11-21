# whitespacelearning-lms (WS) — Implementation status

As-built ≠ intent. This file records what actually shipped, and every place
the code departed from `design.md`.

| Milestone | State | PR |
|---|---|---|
| WS0 — the spec | ✅ shipped | [#8](https://github.com/marvelvarghese/whitespace-learning/pull/8) |
| WS1 — staff roles | ✅ shipped | WS-2 (this PR) |
| WS2 — media on R2 and the course page | | |
| WS3 — threads | | |
| WS4 — notes | | |
| WS5 — courses and the desk | | |
| WS6 — public site and sign-in | | |

## Departures from the design

**WS0:** this `orun` version has no `work sync`. The epics, milestones and tasks were created with the Orunbase MCP tools, not by the merge.

**WS1:**
- **Teacher role value:** the teacher role keeps the baseline's `instructor` value (labelled "Teacher"), so existing accounts and JWTs keep working. The new role is `ta`.
- **Who may edit:** `courses.teachers` (has-many) now decides who may edit a course and its lessons and quizzes. `courses.instructor` stays, as "Lead teacher" shown to learners.
- **Moved to later milestones:** the studio Dashboard view and the "Studio" branding move to WS6 (one header everywhere). TA thread moderation lands with threads in WS3. WS1 gives TAs read access to their academies' courses and lesson bodies, and no write access.
