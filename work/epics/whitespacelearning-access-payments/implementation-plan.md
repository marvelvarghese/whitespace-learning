# whitespacelearning-access-payments — implementation plan

## AP0 — the spec
Declared by WS-1, together with the WS and LC epics.

## AP1 — access modes, locks and grants ✅
`courses.access`, `access-grants` and `access-requests`, the studio's Access & pricing tab (modes, locks and people with access), Dashboard › Access requests, and the learner's Request access and 🔒 states on Courses.

**Done when**
- invite-only and hidden courses behave as described; a request is approved and enrols the learner
- the date, prerequisite, enrolment-window and lesson-order locks block content in access tests
- an admin grants and removes access for a person and a group, and "People with access" shows the source

## AP2 — paid courses with Razorpay
Uses one platform merchant account from three workspace secrets (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`; see AP-B). There is no platform fee (AP-A).

Dashboard › Payments (connect Razorpay, currency, GST, payouts and the refund rule shown), course price and strike-through price, the checkout sheet, `orders`, and the signed webhook that creates the grant.

**Done when**
- a stage learner pays ₹999 by UPI test mode and is enrolled
- replaying the webhook does not double-enrol; an unsigned call is refused

## AP3 — coupons, instalments and refunds

**Done when**
- a 20% coupon and a free coupon apply at checkout, and their use counts go down
- 3 instalments create 3 orders
- a refund within the rule revokes the grant

## AP4 — international cards

**Done when**
- an academy connects Stripe and a test card payment from abroad enrols the learner

## AP5 — each academy's own payment account

Dashboard › Payments lets an academy admin connect its own Razorpay account. The keys are stored encrypted with a key kept in a Worker secret, never returned by any API. Checkout and the webhook pick the course's academy's account, falling back to the platform account from AP2.

**Done when**
- an academy's sale settles to its own Razorpay account
- its keys can be replaced but never read back
