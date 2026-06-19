# Cloud Run Webhook Worker SOP

This SOP describes a future GCP Cloud Run worker for the NaiL Ops Reliability
Desk proof-of-work. It is a production-architecture runbook, not an implemented
service in this repository.

## Purpose

The current app receives Retell webhooks through a Convex HTTP endpoint. That is
enough for the present proof-of-work: signed webhook ingestion, normalization,
CRM sync simulation, QA classification, ticket creation, and incident review.

A future Cloud Run worker may still be useful when the integration surface grows
beyond the current demo:

- Retell webhook delivery needs stricter operational isolation.
- CRM retries need queues, backoff, and dead-letter handling.
- Meilisearch indexing should not block call ingestion.
- Replay tooling needs controlled access to prior webhook payloads.
- Structured logs and alerts need to be grouped around integration jobs.
- Real CRM adapters need provider-specific timeout, rate-limit, and retry
  behavior.

Cloud Run should be introduced only when those operational needs are real. It
should not be added just to make the architecture look more complex.

## Proposed Flow

Future production flow:

```txt
Retell
-> Cloud Run worker
-> verify signature from raw request body
-> normalize payload
-> call Convex internal mutation/action
-> enqueue optional CRM retry and Meilisearch indexing jobs
```

Convex remains the system of record. Cloud Run is an integration worker and
control point around external inputs and side effects.

## Responsibilities

The Cloud Run worker would own:

- raw-body Retell signature validation before JSON parsing
- request ID and webhook ID extraction
- payload normalization into the existing call-processing input shape
- structured logging for each ingestion step
- idempotency checks or idempotency keys before writing duplicates
- retry and dead-letter handling for external side effects
- CRM adapter jobs for real ServiceTitan, Jobber, Housecall Pro, or other CRM
  integrations
- replay tooling for approved operators
- Meilisearch indexing jobs
- operational alerts for failed ingestion, retry exhaustion, and stale indexes

The worker should not become the primary business database. It should prepare,
validate, route, retry, and log integration work.

## What Should Stay In Convex

Keep these responsibilities in Convex unless there is a concrete reason to move
them:

- canonical call records
- CRM sync attempt records
- ticket records
- organization, location, and agent configuration
- config changes and retest evidence
- public/demo read queries used by the Next.js UI
- internal mutations that enforce the final saved record shape
- source-of-truth incident bundle retrieval for `/calls/{callId}`

Convex should keep deciding what the saved operational record is. Cloud Run can
submit normalized input and job results, but Convex should remain the place the
UI trusts.

## What Could Move To Cloud Run Later

Move these only when the integration needs outgrow the current Convex endpoint:

- Retell webhook entrypoint
- raw-body signature verification
- provider-specific CRM adapters
- retry queues and dead-letter queues
- replay endpoints or replay CLI support
- Meilisearch indexing and reindex orchestration
- alert fanout to Slack, email, PagerDuty, or another incident channel
- long-running enrichment that should not live in a request path

## Environment Variables And Secrets

Expected future worker configuration:

```txt
RETELL_WEBHOOK_SECRET=<Retell webhook signing key or API key used by Retell signature verification>
CONVEX_URL=<target Convex deployment URL>
CONVEX_DEPLOY_KEY=<server-side key or token with only required permissions>
MEILISEARCH_HOST=<private Meilisearch host>
MEILISEARCH_API_KEY=<indexing key, not a browser key>
CRM_PROVIDER_SECRETS=<provider-specific secrets stored in Secret Manager>
GOOGLE_CLOUD_PROJECT=<GCP project ID>
LOG_LEVEL=info
ENVIRONMENT=production|staging|local
```

Secrets should live in GCP Secret Manager or the approved deployment secret
store. Do not commit them, print them in logs, place them in screenshots, or
copy them into runbooks.

## Logs To Check During Incident Debugging

During an ingestion incident, check logs in this order:

1. Retell delivery logs: confirm the webhook was sent and note response status.
2. Cloud Run request logs: confirm request time, route, response status, latency,
   and request ID.
3. Cloud Run structured app logs: check signature result, normalization result,
   idempotency decision, Convex write result, CRM job status, and indexing job
   status.
4. Convex logs: confirm the internal mutation/action was called and whether the
   call, CRM sync attempt, and ticket were saved.
5. CRM provider logs or API responses: confirm timeout, validation, rate-limit,
   or business-rule failure.
6. Meilisearch logs: confirm indexing success, rejected documents, or stale task
   queues.
7. UI route `/calls/{callId}`: confirm the operator-facing incident bundle
   matches the saved Convex evidence.

Logs should include safe identifiers such as `callId`, `retellCallId`,
`requestId`, `crmSyncAttemptId`, and `indexingJobId`. Logs should not include
secrets, signatures, auth headers, or private full transcripts unless approved
for the environment.

## Failure Modes

| Failure | Expected handling |
| --- | --- |
| Bad signature | Reject with `401`, log safe reason, do not parse or write payload. |
| Malformed payload | Reject with `400`, log schema reason and Retell call ID if safely available. |
| CRM timeout | Save the call if valid, mark CRM attempt `retry_queued` or `failed`, retry with backoff. |
| Duplicate webhook | Return an idempotent success for the existing call and do not create duplicate tickets. |
| Indexing failure | Save canonical Convex records, retry indexing asynchronously, alert if retries exhaust. |
| Convex write failure | Do not claim ingestion succeeded; retry if transient or dead-letter the event with safe metadata. |

## Operator Checklist

Use this checklist when a Retell call does not appear correctly in the
Reliability Desk.

1. Confirm the Retell call exists and has an analyzed webhook event.
2. Check the Retell webhook delivery status and response code.
3. If the response was `401`, inspect signature configuration and confirm the
   correct webhook secret/key is deployed.
4. If the response was `400`, inspect the normalized payload error and compare
   it with the expected `call_analyzed` shape.
5. Search Cloud Run logs by `retellCallId` or request timestamp.
6. Check whether the worker marked the event as duplicate.
7. Check Convex for the canonical `callId`.
8. If Convex has the call but no CRM sync attempt, inspect CRM job logs.
9. If Convex has the call but search cannot find it, inspect Meilisearch
   indexing logs and reindex that call.
10. Open `/calls/{callId}` and confirm the UI shows the saved call, CRM sync,
    ticket, and incident evidence.
11. If replay is required, use approved replay tooling. Do not resend copied
    raw payloads from chat, screenshots, or local notes.

## Implemented Now

Current repository state:

- Retell webhook ingestion is handled by Convex at `/retell/webhook`.
- The Convex endpoint reads the raw request body before signature validation.
- Signed Retell webhook verification is required unless unsigned local testing
  is explicitly enabled.
- Normalization, simulated CRM processing, QA classification, ticket creation,
  and Convex writes already exist for the proof-of-work path.
- Synthetic operational volume and incident UI already exist.
- No Cloud Run service, queue, dead-letter topic, CRM adapter worker, replay
  endpoint, or Meilisearch indexing job is implemented.

## Future Work

- Define the exact Cloud Run request contract and response contract.
- Decide whether Cloud Tasks, Pub/Sub, or another queue owns retries.
- Add idempotency storage keyed by Retell call ID or canonical call ID.
- Move real CRM adapter jobs into the worker when real CRM integrations exist.
- Add Meilisearch indexing jobs after the search projection is defined.
- Add replay tooling with authentication, audit logs, and retention controls.
- Add alerts for bad signature spikes, Convex write failures, CRM retry
  exhaustion, and indexing backlog.
