# NaiL Ops Reliability Desk

An ops console for tracing AI receptionist calls through CRM sync, incident
tickets, root cause, and retest evidence.

Live app: [nail-ops.vercel.app](https://nail-ops.vercel.app)

![Today's Ops Risks](docs/assets/nail-ops-todays-risks.png)

[Incident report screenshot](docs/assets/nail-ops-incident-report.png) ·
[Review queue screenshot](docs/assets/nail-ops-review-queue.png)

## Why This Exists

A voice agent can collect the right information and still fail operationally.
The CRM can reject a payload. A location can miss a job-type mapping. A config
change can sit unretested.

This project shows the operator layer around those failures:

- what happened on the call
- what the CRM accepted or rejected
- why the record needs review
- who owns the fix
- what retest evidence proves the issue is closed

## What Is Real

- Next.js app deployed on Vercel.
- Convex-backed production data.
- Signed Retell webhook ingestion.
- Real Retell web test calls ingested into Convex.
- Convex-created call records, CRM sync attempts, and tickets.
- Fresh Retell incidents that correctly show config/retest work still pending.

## What Is Simulated

- Demo customer names, callers, addresses, phone numbers, transcripts, and CRM
  identifiers.
- ServiceTitan, Jobber, and Housecall Pro integrations.
- Synthetic operational volume used to make review queues and ledgers realistic.
- Future Meilisearch and Cloud Run paths described in SOPs.

Synthetic records are labeled as synthetic and should not be described as real
customer traffic or real CRM activity.

## Core Demo

Primary incident:

```txt
Front Range Roofing / Denver / INVALID_JOB_TYPE
```

A roof leak call captures the needed information, but the CRM delivery fails
because the Denver location is missing the `roof_leak -> job_type_id` mapping.
The fix is a location-specific config change followed by a retest, not a prompt
rewrite.

Open:

```txt
/calls/demo-roof-leak
```

## Architecture

```txt
Retell webhook
-> Convex HTTP action
-> payload normalizer
-> simulated CRM adapter
-> QA classifier
-> Convex call, CRM sync, ticket, config, and retest records
-> Next.js ops console
```

Production Vercel reads from production Convex. Local Convex may be empty until
seeded. `/calls/demo-roof-leak` may use a narrow local fallback for the pinned
demo incident; arbitrary call IDs are expected to be Convex-backed.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Convex
- Retell webhook ingestion
- Vitest
- ESLint
- Vercel

## Run Locally

```bash
npm install
npm run dev
```

Run Convex separately when working against local backend state:

```bash
npx convex dev
```

Seed only trusted demo data:

```bash
npm run seed
```

The seed mutation is gated. Set `ALLOW_SEED_MUTATION=true` only for the seed
run, then disable it again. For unsigned local webhook testing, set
`RETELL_WEBHOOK_ALLOW_UNSIGNED=true` only in the target Convex environment and
turn it off after the test.

## Checks

```bash
npm run lint
npm run test
npm run build
git diff --check
```

## Docs

- [Meilisearch ops search SOP](docs/meilisearch-ops-search-sop.md)
- [Cloud Run webhook worker SOP](docs/cloud-run-webhook-worker-sop.md)
- [Retell webhook local testing](docs/retell-webhook-local-test.md)
- [Retell manual agent notes](docs/retell-manual-agent-notes.md)
- [Convex setup](docs/convex-setup.md)

## Limitations

- This is proof-of-work, not a complete production operating system.
- CRM adapters are simulations and do not call real CRM APIs.
- There is no real ServiceTitan, Jobber, or Housecall Pro OAuth flow.
- Synthetic demo volume is not real customer volume.
- Auth, tenant permissions, retention, redaction, alerting, replay tooling, and
  real CRM retry workers would need more work before production use.
