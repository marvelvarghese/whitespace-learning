# whitespacelearning-access-payments — risks and open questions

## AP-A — Payments and refunds (RISK, mitigated; fee question RESOLVED)

Money is involved, so these rules hold:

- Enrolment comes only from a verified provider webhook.
- Webhook handlers are idempotent.
- Refunds revoke the grant.
- Prices include GST.
- The academy is the merchant of record on its own Razorpay account. WhiteSpaceLearning never holds the money.

**Resolved 2026-11-21 (owner):** no platform fee for now. Each sale goes to the merchant account in full. A fee can be added later as its own milestone.

## AP-B — Where the Razorpay credentials come from (SETTLED for AP2)

Orunbase has no Razorpay integration ("No secret-source capability for this provider"), so the keys can't be brokered the way the Cloudflare and Supabase ones are.

**For AP2:** the owner adds three workspace secrets in the Orunbase console: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`, all test-mode first. The CMS Worker reads them on stage and prod. That gives the platform **one** merchant account, which is fine while a single academy runs on it.

**Per-academy accounts are deferred to AP5,** as the design wants: each academy connects its own account from Dashboard › Payments, with keys stored encrypted and never readable back.

The webhook URL is `https://whitespace-learning-cms-<env>.cookpool.workers.dev/api/lms/payments/razorpay`.
