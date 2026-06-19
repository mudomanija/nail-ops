# Maintainer Guide

## Project Purpose

NaiL Ops Reliability Desk is a proof-of-work operations console for reviewing
AI receptionist calls, CRM sync attempts, location configuration, incident
tickets, and regression evidence.

The project is designed to show whether an operator can trace a call from
conversation output to CRM payload, failure reason, recommended fix, and retest
evidence. It is not a full production CRM, telephony system, search service, or
customer data store.

## Production Boundaries

- The production Vercel app reads from the production Convex deployment.
- Local Convex may be empty until it is seeded.
- The Retell webhook is a Convex HTTP endpoint at `/retell/webhook`.
- Public webhook ingestion must require valid Retell signature verification.
- Unsigned webhook requests are only acceptable for explicit local testing.
- Do not change production deployment settings, production environment
  variables, or provider credentials without approval.

## Real Vs Simulated

Real parts:

- Next.js App Router UI.
- Convex schema, queries, mutations, and HTTP webhook route.
- Retell payload normalization.
- Retell webhook signature verification.
- A documented Retell manual web-call test using synthetic caller data.
- Production Convex webhook visibility showing Retell reached the endpoint and
  was rejected when signature verification failed.

Simulated parts:

- Organizations, callers, phone numbers, addresses, transcripts, CRM IDs, and
  operational volume.
- CRM adapters for ServiceTitan, Jobber, and Housecall Pro.
- CRM sync outcomes, tickets, config changes, and regression runs generated for
  demo volume.
- Future Meilisearch and Cloud Run workflows described in SOP docs.

## Protected Areas

Do not change these casually:

- Retell webhook signature verification in `src/lib/retell-webhook-signature.ts`
  and `convex/http.ts`.
- Convex schema in `convex/schema.ts`.
- Seed gate behavior in `convex/seed.ts`.
- Production environment variables, Vercel settings, Convex deployment config,
  and Retell keys.
- The distinction between real Retell call visibility and synthetic operational
  records.
- Arbitrary `/calls/{callId}` detail behavior, which must remain Convex-backed.

The route `/calls/demo-roof-leak` may keep a narrow local fallback for the pinned
demo incident. Do not extend that fallback to arbitrary real call IDs.

## Safe Change Rules

- Keep changes scoped to the requested behavior.
- Do not modify app behavior, UI, Convex schema, webhook security, seed/data
  logic, or deployment settings unless the task explicitly requires it.
- Preserve idempotency for webhook ingestion.
- Preserve the seed gate: demo seeding must require an explicit environment
  variable.
- Never commit secrets, signatures, raw private transcripts, auth headers, or
  provider API keys.
- Check `git diff` before finishing and call out any unexpected file changes.

## Data Honesty Rules

- Never represent synthetic calls as real Retell calls.
- Do not fabricate Retell calls, call IDs, webhook delivery, CRM writes, or CRM
  integrations.
- Do not claim ServiceTitan, Jobber, or Housecall Pro are connected; current CRM
  adapters are simulations.
- Do not hide pending configuration, failed signature checks, blocked web-call
  attempts, or needed retests.
- State clearly when evidence is local-only, synthetic, production-visible, or
  fully ingested.

## UI Rules

- Keep the warm, dense ops-console style.
- Preserve operational language: calls, CRM sync, mapping, ticket, root cause,
  recommended fix, retest evidence, and client-safe explanation.
- Avoid generic SaaS language, broad product claims, and abstract AI hype.
- Do not turn the app into a marketing landing page.
- Do not make visual changes as part of backend, docs, or cleanup work.

## Testing Expectations

Before finishing a normal code or documentation cleanup, run:

```bash
npm run lint
npm run test
npm run build
git diff --check
```

For behavior changes, add or update focused tests around the affected logic.
Important test areas include:

- Retell signature verification.
- Retell payload normalization.
- CRM adapter simulation behavior.
- QA classification.
- Synthetic operational volume invariants.
- Webhook idempotency and seed behavior when changed.

## Local Development

```bash
npm run dev
npm run lint
npm run test
npm run build
```

To use local Convex, run Convex separately and make sure `.env.local` points to
the intended local or cloud deployment. Local Convex state may be empty until
`ALLOW_SEED_MUTATION=true` is set for a trusted seed run and then disabled.

## Deployment Notes

- Production Vercel uses production Convex.
- Local Convex may not contain the same records as production.
- `/calls/demo-roof-leak` is the only route allowed to rely on a narrow local
  fallback for the pinned demo incident.
- Arbitrary real call IDs must remain backed by Convex records.
- A real Retell webhook reaching Convex is not the same as successful ingestion;
  signature verification, normalization, writes, and UI visibility must all be
  verified before claiming an end-to-end pass.
