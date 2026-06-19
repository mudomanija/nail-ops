# Retell Webhook Local Test

This phase uses a Convex HTTP endpoint, not a Next.js API route:

```txt
POST /retell/webhook
```

Production webhook requests require Retell signature verification. Unsigned
local requests are rejected unless the Convex environment variable
`RETELL_WEBHOOK_ALLOW_UNSIGNED` is set to exactly `true`.

Keep Convex running in one terminal from the repository root:

```bash
npx convex dev
```

Keep the Next.js app running in another terminal only if you also want to view the UI:

```bash
npm run dev
```

## Local URL

This checkout is configured with a local Convex backend:

```txt
NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3210
```

Use the local HTTP action host:

```txt
http://127.0.0.1:3211/retell/webhook
```

If your `.env.local` uses a cloud Convex URL such as `https://example.convex.cloud`, use the matching HTTP actions host instead:

```txt
https://example.convex.site/retell/webhook
```

## Convex environment variables

Set these in Convex, not in committed source files:

```txt
RETELL_API_KEY=<real Retell API key in the target Convex deployment>
RETELL_WEBHOOK_ALLOW_UNSIGNED=false
```

Retell signs webhooks with the one API key marked as the workspace's **Webhook
Key** in Retell Settings. A different valid Retell API key will produce
`digest_mismatch`. If production returns `401` while the signature header and
timestamp are valid, confirm that the value stored as `RETELL_API_KEY` matches
that designated key, then inspect the safe `[retell-webhook-signature]` Convex
log entry. The log records only header presence, timestamp age, and the reason
category; it never records the key, signature, body, or transcript.

For local unsigned curl testing only, temporarily set:

```txt
RETELL_WEBHOOK_ALLOW_UNSIGNED=true
```

Do not put real secrets in README files, docs, screenshots, curl examples, or
checked-in env files.

## Sample unsigned local curl

```bash
curl -X POST "http://127.0.0.1:3211/retell/webhook" \
  -H "Content-Type: application/json" \
  -d '{
    "event": "call_analyzed",
    "call": {
      "call_id": "retell_local_roof_leak_001",
      "transcript": "Caller Mike Johnson reported an emergency roof leak at 123 Pine St and booked service.",
      "call_analysis": {
        "call_summary": "Mike Johnson called about an emergency roof leak and booked service.",
        "custom_analysis_data": {
          "caller_name": "Mike Johnson",
          "caller_phone": "555-0104",
          "service_address": "123 Pine St, Denver, CO",
          "job_type": "roof_leak",
          "urgency": "emergency",
          "lead_quality": "high",
          "booking_status": "booked",
          "human_requested": false,
          "pricing_question": false,
          "out_of_area": false
        }
      }
    }
  }'
```

This sample uses synthetic caller data and intentionally omits `job_type_id`, so
the ServiceTitanSim adapter should fail with `INVALID_JOB_TYPE` and create a
ticket. It only works when `RETELL_WEBHOOK_ALLOW_UNSIGNED=true`.

If unsigned requests are not explicitly enabled, the expected response is `401`:

```json
{
  "status": "rejected",
  "error": "Invalid Retell webhook signature."
}
```

## First request

The first request for a new `call_id` returns `status: ingested`:

```json
{
  "status": "ingested",
  "callId": "retell_local_roof_leak_001",
  "crmSyncAttemptId": "retell_local_roof_leak_001-crm-sync-2026-06-18T00:00:00.000Z",
  "ticketId": "retell_local_roof_leak_001-ticket-2026-06-18T00:00:00.000Z",
  "classifierFinding": {
    "needsReview": true,
    "issueType": "crm_mapping_error",
    "severity": "critical",
    "rootCause": "The location is missing the job-type mapping required by the CRM.",
    "recommendedFix": "Add the location-specific job-type mapping, then retry and retest the CRM sync.",
    "clientSafeExplanation": "The CRM could not recognize the selected service type, so the location setup needs a mapping update."
  }
}
```

The timestamp portion of `crmSyncAttemptId` and `ticketId` will be different on every request.

## Repeated request

Run the same valid signed request again without changing `call.call_id`. The
repeated request returns the existing call instead of creating another call, CRM
sync attempt, or ticket:

```json
{
  "status": "already_ingested",
  "callId": "retell_local_roof_leak_001",
  "existingRecord": true
}
```

## Verify records

Open the local Convex dashboard while `npx convex dev` is running and inspect:

- `calls`: find `id = retell_local_roof_leak_001`
- `crmSyncAttempts`: find `callId = retell_local_roof_leak_001`
- `tickets`: find `callId = retell_local_roof_leak_001`

After both requests, each table should contain only one matching record for
this `call_id`.

The call record should include `sourceEvent = retell.call_analyzed`,
`route = /retell/webhook`, and the raw webhook payload for debugging. Keep test
payloads synthetic; do not send private customer transcripts to a public demo
deployment.
