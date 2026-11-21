# web-console-next — retired to a redirect

This was the Whitespace Learning web console (Next.js on Workers). The console is
now the **Payload admin** (`apps/cms`, specs/epics/whitespace-learning-console), and
this component keeps only the old URL alive:
`whitespace-learning-web-console-next-<env>.cookpool.workers.dev` answers every
request with a `308` to the same page's place in the CMS of the same
environment, so bookmarks, old links and old OAuth returns land in Payload.

The console's UI, its models and its tests were removed in PX4. The models
the admin still uses were copied into `apps/cms/src/lib/whitespace-learning/models/` with
their tests; the rest is in git history.

- [Overview](docs/overview.md)
- [Architecture](docs/architecture.md)
- [Runbook](docs/runbook.md)
