# whitespacelearning-access-payments — risks and open questions

## AP-A — Payments and refunds (RISK, mitigated)

Money is involved, so these rules hold:

- Enrolment comes only from a verified provider webhook.
- Webhook handlers are idempotent.
- Refunds revoke the grant.
- Prices include GST.
- The academy is the merchant of record on its own Razorpay account. WhiteSpaceLearning never holds the money.

Open question: does the platform take a fee per sale? This needs an owner call before AP2 starts.
