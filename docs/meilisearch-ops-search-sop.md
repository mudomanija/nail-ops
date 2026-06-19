# Meilisearch Ops Search SOP

This SOP describes a future Meilisearch search layer for the NaiL Ops
Reliability Desk proof-of-work. It is an operator plan, not an implemented
production service in this repository.

## Purpose

Meilisearch would give operators a fast text search surface across call
transcripts, Retell summaries, extracted fields, CRM sync failures, tickets,
and incident reports.

The goal is not to replace Convex. Convex remains the source of truth for calls,
CRM sync attempts, tickets, locations, agents, and incident evidence.
Meilisearch would hold a denormalized search document that points back to the
canonical call detail route:

```txt
/calls/{callId}
```

Use Meilisearch when an operator remembers a phrase, error code, client name,
location, issue type, or incident clue but does not know the exact call ID.

## Proposed Index

```txt
ops_call_search
```

One document should represent one searchable call investigation bundle. The
document can combine the call, organization, location, agent, latest CRM sync
attempt, linked ticket, and incident-report text.

## What Gets Indexed

Index operational evidence that helps an operator find a call or incident:

- call IDs and Retell call IDs
- organization and location names
- agent and prompt version
- transcript text
- Retell or app call summary
- captured fields from post-call analysis
- job type, urgency, lead quality, and booking status
- escalation flags such as human requested, pricing question, and out of area
- CRM provider, CRM status, and CRM error code
- QA issue type and ticket severity
- root cause and recommended fix
- client-safe explanation or client reply draft
- incident report sections
- creation or ingestion time

Do not index secrets, provider API keys, raw signatures, private tokens, or
unredacted production customer data unless the production privacy policy and
retention controls explicitly allow it.

## Searchable Fields

The proposed document should expose these fields for search, filtering, or
display:

| Field | Source |
| --- | --- |
| `callId` | Convex call ID |
| `retellCallId` | Retell payload or `rawPayload.call.call_id` when available |
| `organization` | Organization name |
| `location` | Location name |
| `agent` | Agent name or ID |
| `promptVersion` | Call or location prompt version |
| `transcript` | Flattened transcript turns |
| `callSummary` | Retell summary or app `aiSummary` |
| `capturedFields` | Extracted post-call fields |
| `jobType` | Extracted job type |
| `urgency` | Extracted urgency |
| `leadQuality` | Retell custom analysis data when available |
| `bookingStatus` | Extracted booking status |
| `humanRequested` | Retell custom analysis data when available |
| `pricingQuestion` | Retell custom analysis data when available |
| `outOfArea` | Retell custom analysis data when available |
| `crmProvider` | CRM sync provider |
| `crmStatus` | CRM sync status |
| `crmErrorCode` | CRM sync error code |
| `issueType` | QA classifier issue type |
| `severity` | Ticket severity |
| `rootCause` | Ticket or incident root cause |
| `recommendedFix` | Ticket recommended fix |
| `clientReplyDraft` | Future client-safe reply draft; currently closest to `clientSafeExplanation` |
| `createdAt` | Call time or ingestion timestamp |

Some of these fields are present in the current Convex tables. Others are
future projection fields derived from Retell raw payloads or incident-report
generation. The index should make that distinction explicit in code when it is
implemented.

## Example Operator Searches

Operators should be able to find incident bundles with searches such as:

```txt
INVALID_JOB_TYPE
caller asked for human
roof leak emergency
pricing question
missing address
out of service area
no CRM confirmation
```

Each result should show enough context to avoid opening every record:

- call time
- organization
- location
- agent or prompt version
- issue type
- CRM status and error code
- severity
- short highlighted snippet
- link to `/calls/{callId}`

## Indexing Flow

Future production flow:

```txt
Convex call/ticket/CRM records change
-> build a search projection
-> upsert document into ops_call_search
-> operator search result links back to /calls/{callId}
```

Implementation choices:

- A Convex action could write directly to Meilisearch after a successful call
  ingestion.
- A future Cloud Run worker could index asynchronously after Retell ingestion,
  CRM retry jobs, or incident report updates.
- A scheduled reindex job could rebuild the whole index from Convex when fields
  change or the index mapping is updated.

For reliability, indexing should be treated as eventually consistent. A failed
index write should not block the canonical Convex call record from being saved.

## Failure Handling

Expected failures:

- Meilisearch unavailable
- rejected document because the projection shape changed
- stale index document after a Convex update
- duplicate indexing job
- missing linked CRM sync or ticket record
- accidental inclusion of fields that should not be searchable

Handling rules:

1. Keep the Convex write as the source-of-truth operation.
2. Log the indexing failure with `callId`, job ID, and reason.
3. Retry transient Meilisearch failures with backoff.
4. Send permanent projection errors to an operator-visible queue or dead-letter
   log.
5. Make indexing idempotent by using `callId` as the document primary key unless
   a stronger canonical ID is introduced.
6. Do not retry by replaying raw private payloads through ad hoc scripts.

## Reindex Procedure

Use this procedure when the index is stale, a new searchable field is added, or
search relevance needs a clean rebuild.

1. Confirm Convex production data is healthy before changing the search index.
2. Create or clear the target Meilisearch index `ops_call_search`.
3. Configure searchable, filterable, sortable, and displayed fields.
4. Read canonical calls from Convex in bounded batches.
5. For each call, join the current organization, location, agent, CRM sync
   attempt, ticket, and incident evidence.
6. Build one search projection per call.
7. Upsert by `callId`.
8. Record the reindex run ID, start time, end time, document count, error count,
   and code version.
9. Spot-check known searches:
   - `INVALID_JOB_TYPE`
   - `caller asked for human`
   - `roof leak emergency`
   - `missing address`
10. Open several result links and confirm they land on `/calls/{callId}` with
    matching Convex evidence.

Do not delete Convex records as part of reindexing. Reindexing repairs the
search copy only.

## Privacy And Security Notes

- Convex remains the permission and truth boundary.
- Meilisearch should be private to the backend or worker network, not exposed
  directly to public browsers.
- Search responses should return only fields the operator is allowed to see.
- Do not index Retell signatures, API keys, auth headers, provider secrets, or
  full raw payloads.
- Redact or omit phone numbers and addresses if this moves beyond synthetic
  proof-of-work data.
- Keep retention rules explicit. Search indexes are easy to forget during data
  deletion or customer export work.
- Use separate indexes or environments for local, staging, and production data.

## Implemented Now

Current repository state:

- Convex stores calls, CRM sync attempts, tickets, config changes, and test
  evidence.
- Retell webhook ingestion exists through the Convex HTTP endpoint.
- Signed Retell webhook verification is enforced unless unsigned local testing
  is explicitly enabled.
- Synthetic operational volume exists.
- The call detail UI exists at `/calls/{callId}`.
- No Meilisearch package, index, worker, or production search service is
  implemented.

## Future Work

- Choose hosted Meilisearch or self-hosted Meilisearch.
- Define the exact `ops_call_search` document projection.
- Add a backend-only indexing job.
- Add a reindex command or worker endpoint with operator authentication.
- Add alerting for indexing failures and stale document counts.
- Add a UI search box only after the backend search path is reliable.
