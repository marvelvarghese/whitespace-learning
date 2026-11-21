# whitespacelearning-access-payments — design

## 1. Resources and surfaces

New collections and fields:

- **`courses.access`:** `{ mode: free | paid | invite | hidden, price, compareAt, instalments, opensAt, closesAt, prerequisite, sequential, accessFor }`.
- **`access-grants`:** `{ id: agr_…, course, learner | group, source: paid | group | granted | coupon, grantedBy, endsAt, revokedAt }`. A learner can open course content only with an active grant (WS-F). An enrolment is the grant plus progress.
- **`access-requests`:** `{ id: arq_…, course, learner, status: pending | approved | declined, decidedBy }`.
- **`orders`:** `{ id: ord_…, course, learner, amount, gst, coupon, provider: razorpay | stripe, providerRef, status }`. The provider webhook (signed, idempotent on `providerRef`) marks an order paid and creates the grant.
- **`coupons`:** `{ code, percentOff | free, uses, expiresAt, courses }`.
- **Provider credentials:** academy payment-provider keys are stored as brokered secrets, never in Payload fields.

Surfaces: the studio's Access & pricing tab, Dashboard › Payments and Access requests, the learner checkout sheet, and the 🔒 states on Courses.

