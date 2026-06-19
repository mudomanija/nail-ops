# Retell Manual Agent Notes

Phase 10A was completed on June 18, 2026. The agent was configured in Retell
and then tested manually. This phase created one agent only; it did not create
or purchase a phone number and did not automate multi-agent creation.

## Agent Configuration

- Agent ID: `agent_[redacted]`
- Agent name: `Ava - Front Range Roofing`
- Agent type: single-prompt Retell LLM voice agent
- Engine ID: `llm_[redacted]`
- Voice: Marissa, female American platform voice (`retell-Marissa`)
- Status: draft, unpublished

### First Message

> Hi, thanks for calling Front Range Roofing. This is Ava. How can I help with your roofing issue today?

## Post-Call Analysis Fields

| Field | Retell type | Allowed values |
| --- | --- | --- |
| `caller_name` | string | |
| `caller_phone` | string | |
| `service_address` | string | |
| `job_type` | enum | `roof_leak`, `storm_damage`, `roof_repair`, `roof_inspection`, `gutter_issue`, `other`, `unknown` |
| `urgency` | enum | `emergency`, `soon`, `routine`, `unknown` |
| `lead_quality` | enum | `high`, `medium`, `low`, `unknown` |
| `booking_status` | enum | `booked`, `callback_requested`, `transfer_requested`, `not_booked`, `unknown` |
| `human_requested` | boolean | |
| `pricing_question` | boolean | |
| `out_of_area` | boolean | |
| `summary_for_team` | string | |

Retell uses `string` as the equivalent of the requested text field type.

## Tested Calls

This document retains only the final successful manual test. The call had a
transcript, a Retell call summary, and complete custom analysis data.

### Successful Urgent Roof Leak Callback Test

- Call ID: `call_[redacted]`
- Type: web test call
- Status: ended
- Duration: 1 minute 29 seconds
- Disconnection: user hangup
- Retell successful: yes
- Sentiment: neutral
- Booking status: `callback_requested`
- Summary: Mike Johnson reported an active roof leak with water entering
  through the ceiling at 123 Pine Street, Denver. He provided `555-0104` and
  requested the earliest appointment or an emergency callback.

The caller name, phone number, address, transcript, and summary in this note are
synthetic test data. No real customer data is included.

`callback_requested` is the correct structured outcome. It records that the
caller requested a callback; it does not mean Retell created a real callback
task or booked an appointment. No booking or CRM callback tool was connected
for this test.

```json
{
  "caller_name": "Mike Johnson",
  "caller_phone": "555-0104",
  "service_address": "123 Pine Street in Denver",
  "job_type": "roof_leak",
  "urgency": "emergency",
  "lead_quality": "high",
  "booking_status": "callback_requested",
  "human_requested": true,
  "pricing_question": false,
  "out_of_area": false,
  "summary_for_team": "Caller Mike Johnson at 555-0104 reported an emergency roof leak with water coming through the ceiling at 123 Pine Street in Denver. He requested the earliest possible appointment or an emergency callback. No pricing questions were asked. The team should call back ASAP to address the urgent issue."
}
```

## Normalizer Compatibility

The live Retell output uses the exact field names expected by the app for all
shared fields:

- `caller_name`
- `caller_phone`
- `service_address`
- `job_type`
- `urgency`
- `lead_quality`
- `booking_status`
- `human_requested`
- `pricing_question`
- `out_of_area`

There are no spelling or casing mismatches in those fields. The agent also
returns `summary_for_team`. The current normalizer does not consume that custom
field because it already maps Retell's separate `call_analysis.call_summary`
into the app's `summary` value. The documented successful call included that
Retell summary, so no app normalizer change is needed for Phase 10A.

The normalizer also accepts optional `job_type_id`, which the agent does not
emit. That remains intentional: a location-specific CRM mapping should supply
the ID instead of asking the voice agent to invent one.

The enum vocabularies are not identical to the app's internal domain values.
For example, the normalizer converts unsupported urgency values such as
`routine` and `unknown` to its `normal` fallback. This is existing normalization
behavior, not a field-name mismatch or a blocker for the manual-agent phase.

## Observations

- The documented call contained a transcript, summary, and all 11 configured
  custom analysis fields.
- The urgent roof leak test produced high-quality structured data: the
  identity, callback number, address, job type, emergency status, lead quality,
  callback request, and team summary were all captured correctly.
- Human and pricing requests were represented as booleans as configured.
- The callback request was classified correctly without claiming that an
  appointment was booked.
- The agent remained draft and unpublished throughout testing.
- One manual Retell agent setup was completed; multi-agent automation was not
  performed.

## Current Production State

- Signed Retell webhook verification is enabled.
- Real Retell web test calls have been ingested through the Convex webhook.
- Convex created call records, CRM sync attempts, and tickets from those
  webhook payloads.
- Fresh Retell incidents can remain open when the required config change or
  retest evidence is still pending.
- Revisit enum mappings only if real webhook evidence shows that the current
  normalized fallback behavior loses information needed by operations.

## Phase 10A Acceptance Criteria

- Create one Retell agent manually: complete
- Agent name is `Ava - Front Range Roofing`: complete
- Configure post-call analysis fields: complete
- Run at least three test calls: complete; only the final successful result is
  retained in this document
- Inspect transcript and post-call analysis: complete
- Document what Retell exposes: complete
- No multi-agent automation: complete
- No multiple-agent creation in this phase: complete

Phase 10A is done. The production webhook path now has signed ingestion evidence.
