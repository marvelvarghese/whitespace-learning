# whitespacelearning-access-payments (AP) — Implementation status

As-built ≠ intent.

| Milestone | State | PR |
|---|---|---|
| AP0 — the spec | | |
| AP1 — access modes, locks and grants | ✅ shipped | [#16](https://github.com/marvelvarghese/whitespace-learning/pull/16) |
| AP2 — paid courses with Razorpay | | |
| AP3 — coupons, instalments and refunds | | |
| AP4 — international cards | | |
| AP5 — each academy’s own payment account | | |

## Departures from the design

**AP1:**
- **Access modes.** There are three: Free · Invite only · Hidden. "Paid" comes with AP2.
- **Where staff manage access.** Admins and the course's teachers manage it in the studio, in the new **Access** group: People with access (`access-grants`) and Access requests (`access-requests`). TAs can read both. The design's custom Access & pricing tab and Dashboard panel are not built. Payload's own list and edit views stand in for them.
- **Groups.** A group is a new `learners.cohort` field (admins set it). A grant to a group lets in every learner in that group.
- **Which locks a grant lifts.** A grant lifts the invite-only, hidden, enrolment-deadline and prerequisite locks. It does not lift the opening date.
- **Where the locks are checked.** Locks are enforced on the server: `enrol` refuses locked courses, and `completeLesson` refuses out-of-order lessons. The lesson page redirects to the first unfinished lesson. Access ends N days after joining, if the course sets it.
- **Approving a request.** Approval creates the grant and the enrolment in the request's afterChange hook.
- **Visual check.** Checked locally:
  - The Courses page shows Request access, then "Requested · waiting for approval", plus 🔒 Opens 15 Dec 2026, and hides the hidden course.
  - An admin approval created the grant and the enrolment.
  - A sequential course sent lesson 3 back to lesson 1, with 🔒 in the outline.
