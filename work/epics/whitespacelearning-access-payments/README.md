# Epic: whitespacelearning-access-payments (AP)

**This epic lets an academy decide who can join each course, and charge for it. An admin sets each course to free, invite only, hidden or paid. They can lock it by date, by a prerequisite course, by enrolment window or lesson by lesson. They can give or remove access for a person or a group. Payments go through the academy's own Razorpay account, so WhiteSpaceLearning never holds the money.**

## Status

| Field | Value |
|-------|-------|
| Status | Paused after AP1 ✅. AP2 starts once the three Razorpay secrets are in the workspace (AP-B). |
| Cluster | **AP** (AP0–AP5) |
| Owner(s) | `apps/cms` (course access fields, access-grants, access-requests, orders, coupons, studio views, checkout) · the baseline billing Worker's webhook route |
| Builds on | `whitespacelearning-lms` WS5 (Courses catalogue and enrolment) |
| Decisions locked | (1) Money features come after the core LMS. (2) Razorpay first (INR, UPI); Stripe later for international cards. (3) Enrolment is created only by a verified provider webhook. (4) GST is included in the price. (5) No platform fee for now (AP-A). (6) AP2 uses one platform Razorpay account from workspace secrets; per-academy accounts come in AP5 (AP-B). |
| Gate | AP1 needs no money and can ship on its own. |
| Shipped as | |

## Read order

`design.md` · `implementation-plan.md` · `risks-and-open-questions.md` · `IMPLEMENTATION-STATUS.md`

Design: `design/` (Courses with lock, invite and paid states plus checkout; Edit course › Access & pricing; Dashboard › Payments and Access requests).

## Milestones at a glance

| Milestone | Done when |
|---|---|
| AP0 — the spec | merged with WS-1 |
| AP1 — access modes, locks and grants | invite-only and hidden courses, requests and approvals, four locks, manual grants |
| AP2 — paid courses with Razorpay | a learner pays by UPI and is enrolled by the webhook |
| AP3 — coupons, instalments and refunds | coupons and instalments at checkout; refunds revoke access |
| AP4 — international cards | Stripe card payments |
| AP5 — each academy’s own payment account | an academy’s sales settle to its own Razorpay account |
