import type { ProcessSimulatedCallInput } from "./process-simulated-call";

type RetellCustomAnalysisData = {
  caller_name?: unknown;
  caller_phone?: unknown;
  service_address?: unknown;
  job_type?: unknown;
  job_type_id?: unknown;
  urgency?: unknown;
  lead_quality?: unknown;
  booking_status?: unknown;
  human_requested?: unknown;
  pricing_question?: unknown;
  out_of_area?: unknown;
};

type RetellCallAnalyzedPayload = {
  event?: unknown;
  call?: {
    call_id?: unknown;
    transcript?: unknown;
    call_analysis?: {
      call_summary?: unknown;
      custom_analysis_data?: RetellCustomAnalysisData;
    };
  };
};

export type NormalizedRetellCallInput = ProcessSimulatedCallInput & {
  pricingQuestion: boolean;
  outOfArea: boolean;
};

const defaults = {
  organizationId: "org-front-range-roofing",
  locationId: "loc-front-range-denver",
  agentId: "agent-ava",
  agentVersion: "v1.3",
  promptVersion: "roofing_prompt_v4",
  crmProvider: "ServiceTitanSim",
  businessUnitId: "bu_roofing_denver",
  campaignId: "campaign_emergency_roofing",
} as const;

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0
    ? value
    : undefined;
}

function booleanValue(value: unknown): boolean {
  return typeof value === "boolean" ? value : false;
}

function normalizeUrgency(
  value: unknown,
): ProcessSimulatedCallInput["urgency"] {
  if (
    value === "low" ||
    value === "normal" ||
    value === "urgent" ||
    value === "emergency"
  ) {
    return value;
  }

  return "normal";
}

function normalizeLeadQuality(
  value: unknown,
): ProcessSimulatedCallInput["leadQuality"] {
  if (value === "low" || value === "medium" || value === "high") {
    return value;
  }

  return "medium";
}

function normalizeBookingStatus(
  value: unknown,
): ProcessSimulatedCallInput["bookingStatus"] {
  switch (value) {
    case "booked":
    case "successful_booking":
      return "successful_booking";
    case "lead_created":
    case "lead":
      return "lead_created";
    case "callback_requested":
    case "callback":
      return "callback_requested";
    case "transferred":
    case "transfer":
      return "transferred";
    case "needs_review":
      return "needs_review";
    case "no_booking":
    case "not_booked":
      return "no_booking";
    default:
      return "lead_created";
  }
}

export function normalizeRetellCallAnalyzed(
  payload: RetellCallAnalyzedPayload,
): NormalizedRetellCallInput {
  if (payload.event !== "call_analyzed") {
    throw new Error("Unsupported Retell event. Expected call_analyzed.");
  }

  const call = payload.call ?? {};
  const analysis = call.call_analysis ?? {};
  const custom = analysis.custom_analysis_data ?? {};

  return {
    callId: stringValue(call.call_id) ?? "retell_unknown_call",
    ...defaults,
    callerName: stringValue(custom.caller_name),
    callerPhone: stringValue(custom.caller_phone),
    serviceAddress: stringValue(custom.service_address),
    jobType: stringValue(custom.job_type),
    jobTypeId: stringValue(custom.job_type_id),
    urgency: normalizeUrgency(custom.urgency),
    leadQuality: normalizeLeadQuality(custom.lead_quality),
    bookingStatus: normalizeBookingStatus(custom.booking_status),
    callerAskedForHuman: booleanValue(custom.human_requested),
    escalationHappened: false,
    transcript: stringValue(call.transcript),
    summary: stringValue(analysis.call_summary),
    pricingQuestion: booleanValue(custom.pricing_question),
    outOfArea: booleanValue(custom.out_of_area),
  };
}
