import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const crmProvider = v.union(
  v.literal("ServiceTitanSim"),
  v.literal("JobberSim"),
  v.literal("HousecallProSim"),
);

const transcriptTurn = v.object({
  speaker: v.union(v.literal("Agent"), v.literal("Caller")),
  text: v.string(),
});

const extractedFields = v.object({
  callerName: v.optional(v.string()),
  callerPhone: v.optional(v.string()),
  serviceAddress: v.optional(v.string()),
  jobType: v.optional(v.string()),
  urgency: v.optional(
    v.union(
      v.literal("low"),
      v.literal("normal"),
      v.literal("urgent"),
      v.literal("emergency"),
    ),
  ),
  requestedAction: v.optional(v.string()),
  bookingStatus: v.optional(v.string()),
});

export default defineSchema({
  organizations: defineTable({
    id: v.string(),
    name: v.string(),
    type: v.union(
      v.literal("SMB"),
      v.literal("franchise"),
      v.literal("mid-market"),
    ),
    crmProvider,
  }).index("by_external_id", ["id"]),

  locations: defineTable({
    id: v.string(),
    organizationId: v.string(),
    name: v.string(),
    phoneNumber: v.string(),
    agentId: v.string(),
    promptVersion: v.string(),
    crmProvider,
    crmLocationId: v.string(),
    bookingEnabled: v.boolean(),
    transferNumber: v.string(),
    mappingStatus: v.union(
      v.literal("ready"),
      v.literal("partial"),
      v.literal("missing_mapping"),
    ),
    lastTestResult: v.union(
      v.literal("passed"),
      v.literal("failed"),
      v.literal("needs_review"),
    ),
    goLiveStatus: v.union(
      v.literal("live"),
      v.literal("blocked"),
      v.literal("watching"),
    ),
  }).index("by_external_id", ["id"]),

  agents: defineTable({
    id: v.string(),
    name: v.string(),
    version: v.string(),
    specialty: v.string(),
  }).index("by_external_id", ["id"]),

  calls: defineTable({
    id: v.string(),
    sourceEvent: v.optional(v.string()),
    rawPayload: v.optional(v.any()),
    route: v.optional(v.string()),
    time: v.string(),
    organizationId: v.string(),
    locationId: v.string(),
    agentId: v.string(),
    agentVersion: v.string(),
    promptVersion: v.string(),
    customerName: v.string(),
    outcome: v.union(
      v.literal("successful_booking"),
      v.literal("lead_created"),
      v.literal("callback_requested"),
      v.literal("transferred"),
      v.literal("needs_review"),
      v.literal("no_booking"),
    ),
    sentiment: v.union(
      v.literal("positive"),
      v.literal("neutral"),
      v.literal("negative"),
    ),
    riskScore: v.number(),
    issueType: v.union(
      v.literal("none"),
      v.literal("missing_mapping"),
      v.literal("crm_sync_failed"),
      v.literal("caller_asked_for_human"),
      v.literal("incomplete_address"),
      v.literal("out_of_area"),
      v.literal("below_minimum_job_size"),
      v.literal("pricing_question"),
      v.literal("transfer_failed"),
    ),
    needsReview: v.boolean(),
    transcript: v.array(transcriptTurn),
    aiSummary: v.string(),
    extractedFields,
  }).index("by_external_id", ["id"]),

  crmSyncAttempts: defineTable({
    id: v.string(),
    callId: v.string(),
    expectedAction: v.union(
      v.literal("create_booking"),
      v.literal("create_lead"),
      v.literal("create_task"),
      v.literal("no_action"),
    ),
    provider: crmProvider,
    status: v.union(
      v.literal("synced"),
      v.literal("failed"),
      v.literal("retry_queued"),
      v.literal("blocked"),
    ),
    externalCrmId: v.optional(v.string()),
    errorCode: v.optional(v.string()),
    retryable: v.boolean(),
    rootCause: v.string(),
    payload: v.any(),
    response: v.any(),
  }).index("by_external_id", ["id"]),

  tickets: defineTable({
    id: v.string(),
    callId: v.string(),
    title: v.string(),
    status: v.union(
      v.literal("needs_review"),
      v.literal("in_progress"),
      v.literal("fixed"),
      v.literal("closed"),
    ),
    severity: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("critical"),
    ),
    owner: v.string(),
    rootCause: v.string(),
    recommendedFix: v.string(),
    clientSafeExplanation: v.string(),
    revenueRisk: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
    ),
  }).index("by_external_id", ["id"]),

  configChanges: defineTable({
    id: v.string(),
    ticketId: v.string(),
    locationId: v.string(),
    time: v.string(),
    owner: v.string(),
    changeType: v.union(
      v.literal("crm_mapping"),
      v.literal("routing"),
      v.literal("prompt_rule"),
      v.literal("booking_rule"),
    ),
    description: v.string(),
  }).index("by_external_id", ["id"]),

  testScenarios: defineTable({
    id: v.string(),
    name: v.string(),
    description: v.string(),
    requiredFields: v.array(v.string()),
  }).index("by_external_id", ["id"]),

  testRuns: defineTable({
    id: v.string(),
    scenarioId: v.string(),
    locationId: v.string(),
    relatedCallId: v.optional(v.string()),
    result: v.union(
      v.literal("passed"),
      v.literal("failed"),
      v.literal("needs_review"),
    ),
    requiredFieldsCollected: v.boolean(),
    correctEscalation: v.boolean(),
    correctCrmPayload: v.boolean(),
    promptVersion: v.string(),
    configVersion: v.string(),
    notes: v.string(),
  }).index("by_external_id", ["id"]),
});
