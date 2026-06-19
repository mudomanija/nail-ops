import type {
  Call,
  ConfigChange,
  CrmSyncAttempt,
  Location,
  Organization,
  TestRun,
  Ticket,
} from "./types";

const syntheticOrganizations: Organization[] = [
  {
    id: "org-summit-hvac",
    name: "Summit HVAC",
    type: "mid-market",
    crmProvider: "HousecallProSim",
  },
];

const syntheticLocations: Location[] = [
  {
    id: "loc-front-range-boulder",
    organizationId: "org-front-range-roofing",
    name: "Boulder",
    phoneNumber: "(720) 555-0144",
    agentId: "agent-ava",
    promptVersion: "roofing_prompt_v4",
    crmProvider: "ServiceTitanSim",
    crmLocationId: "SYN-FRR-BOU-001",
    bookingEnabled: true,
    transferNumber: "(720) 555-0145",
    mappingStatus: "ready",
    lastTestResult: "passed",
    goLiveStatus: "live",
  },
  {
    id: "loc-superior-austin",
    organizationId: "org-superior-fencing",
    name: "Austin",
    phoneNumber: "(512) 555-0164",
    agentId: "agent-nora",
    promptVersion: "fencing_prompt_v3",
    crmProvider: "ServiceTitanSim",
    crmLocationId: "SYN-SFG-AUS-001",
    bookingEnabled: true,
    transferNumber: "(512) 555-0165",
    mappingStatus: "partial",
    lastTestResult: "needs_review",
    goLiveStatus: "watching",
  },
  {
    id: "loc-summit-phoenix",
    organizationId: "org-summit-hvac",
    name: "Phoenix",
    phoneNumber: "(602) 555-0174",
    agentId: "agent-mia",
    promptVersion: "hvac_prompt_v2",
    crmProvider: "HousecallProSim",
    crmLocationId: "SYN-SHV-PHX-001",
    bookingEnabled: true,
    transferNumber: "(602) 555-0175",
    mappingStatus: "ready",
    lastTestResult: "passed",
    goLiveStatus: "live",
  },
];

type SyntheticLocation = {
  organizationId: string;
  locationId: string;
  agentId: string;
  agentVersion: string;
  promptVersion: string;
  provider: CrmSyncAttempt["provider"];
  areaCode: string;
  service: string;
};

const volumeLocations: SyntheticLocation[] = [
  {
    organizationId: "org-front-range-roofing",
    locationId: "loc-front-range-denver",
    agentId: "agent-ava",
    agentVersion: "v1.3",
    promptVersion: "roofing_prompt_v4",
    provider: "ServiceTitanSim",
    areaCode: "303",
    service: "roof inspection",
  },
  {
    organizationId: "org-front-range-roofing",
    locationId: "loc-front-range-boulder",
    agentId: "agent-ava",
    agentVersion: "v1.3",
    promptVersion: "roofing_prompt_v4",
    provider: "ServiceTitanSim",
    areaCode: "720",
    service: "roof repair",
  },
  {
    organizationId: "org-superior-fencing",
    locationId: "loc-superior-austin",
    agentId: "agent-nora",
    agentVersion: "v3.0",
    promptVersion: "fencing_prompt_v3",
    provider: "ServiceTitanSim",
    areaCode: "512",
    service: "fence estimate",
  },
  {
    organizationId: "org-summit-hvac",
    locationId: "loc-summit-phoenix",
    agentId: "agent-mia",
    agentVersion: "v2.1",
    promptVersion: "hvac_prompt_v2",
    provider: "HousecallProSim",
    areaCode: "602",
    service: "AC repair",
  },
];

type RiskScenario = {
  key: string;
  count: number;
  issueType: Call["issueType"];
  outcome: Call["outcome"];
  sentiment: Call["sentiment"];
  riskScore: number;
  crmStatus: CrmSyncAttempt["status"];
  errorCode?: string;
  retryable: boolean;
  title: string;
  rootCause: string;
  recommendedFix: string;
};

const riskScenarios: RiskScenario[] = [
  { key: "crm_delivery_failure", count: 3, issueType: "crm_sync_failed", outcome: "successful_booking", sentiment: "neutral", riskScore: 88, crmStatus: "failed", errorCode: "DELIVERY_TIMEOUT", retryable: true, title: "CRM delivery failed after a completed call", rootCause: "The simulated CRM delivery timed out before confirmation.", recommendedFix: "Review the delivery attempt and retry through the simulated CRM queue." },
  { key: "missing_job_type_mapping", count: 3, issueType: "missing_mapping", outcome: "successful_booking", sentiment: "neutral", riskScore: 91, crmStatus: "failed", errorCode: "INVALID_JOB_TYPE", retryable: false, title: "Location is missing a job-type mapping", rootCause: "The location-specific simulated CRM job-type mapping is absent.", recommendedFix: "Add the location mapping and retest this exact synthetic scenario." },
  { key: "caller_asked_for_human", count: 3, issueType: "caller_asked_for_human", outcome: "transferred", sentiment: "negative", riskScore: 76, crmStatus: "blocked", errorCode: "ESCALATION_REQUIRED", retryable: false, title: "Human request needs transfer review", rootCause: "The caller asked for a human and transfer completion was not confirmed.", recommendedFix: "Verify the location transfer path before closing the incident." },
  { key: "pricing_question", count: 3, issueType: "pricing_question", outcome: "lead_created", sentiment: "neutral", riskScore: 56, crmStatus: "synced", retryable: false, title: "Pricing question requires QA review", rootCause: "The caller asked for exact pricing and the response needs a policy check.", recommendedFix: "Confirm the agent avoided an unsupported price promise." },
  { key: "incomplete_high_value_lead", count: 3, issueType: "incomplete_address", outcome: "lead_created", sentiment: "positive", riskScore: 82, crmStatus: "blocked", errorCode: "MISSING_SERVICE_ADDRESS", retryable: true, title: "High-value lead is missing dispatch details", rootCause: "A high-intent caller did not provide a complete synthetic service address.", recommendedFix: "Collect the missing address before CRM delivery." },
  { key: "out_of_area_confusion", count: 2, issueType: "out_of_area", outcome: "needs_review", sentiment: "neutral", riskScore: 68, crmStatus: "blocked", errorCode: "SERVICE_AREA_UNCONFIRMED", retryable: false, title: "Service-area answer was unclear", rootCause: "The synthetic address sits outside the configured service area and routing was inconclusive.", recommendedFix: "Clarify the location boundary rule and review the call." },
  { key: "abandoned_call", count: 2, issueType: "transfer_failed", outcome: "no_booking", sentiment: "negative", riskScore: 64, crmStatus: "blocked", errorCode: "CALL_ABANDONED", retryable: false, title: "Caller abandoned before handoff", rootCause: "The caller disconnected before the transfer or lead workflow completed.", recommendedFix: "Review the abandonment point and confirm callback policy." },
  { key: "negative_sentiment", count: 2, issueType: "caller_asked_for_human", outcome: "callback_requested", sentiment: "negative", riskScore: 72, crmStatus: "synced", retryable: false, title: "Negative sentiment needs follow-up", rootCause: "The caller showed sustained negative sentiment despite a completed callback task.", recommendedFix: "Sample the transcript and prioritize a human follow-up." },
  { key: "wrong_location_routing", count: 2, issueType: "out_of_area", outcome: "needs_review", sentiment: "neutral", riskScore: 84, crmStatus: "blocked", errorCode: "LOCATION_MISMATCH", retryable: false, title: "Call may be routed to the wrong location", rootCause: "The detected service area does not match the selected synthetic location.", recommendedFix: "Correct the routing rule and verify the intended location." },
  { key: "no_crm_confirmation", count: 2, issueType: "crm_sync_failed", outcome: "successful_booking", sentiment: "positive", riskScore: 89, crmStatus: "retry_queued", errorCode: "CONFIRMATION_MISSING", retryable: true, title: "Successful-looking call has no CRM confirmation", rootCause: "The call appears booked, but the simulated CRM returned no confirmation ID.", recommendedFix: "Hold the booking for review until CRM confirmation is present." },
];

const expandedRiskScenarios = riskScenarios.flatMap((scenario) =>
  Array.from({ length: scenario.count }, () => scenario),
);

function pad(value: number) {
  return String(value).padStart(3, "0");
}

function callTime(index: number) {
  const minutes = 7 * 60 + index * 8;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function makeCall(index: number): Call {
  const sequence = index + 1;
  const location = volumeLocations[index % volumeLocations.length];
  const risk = expandedRiskScenarios[index];
  const isRisky = risk !== undefined;
  const caller = `Synthetic Caller ${pad(sequence)}`;
  const phone = `(${location.areaCode}) 555-${String(1000 + sequence).padStart(4, "0")}`;
  const address = isRisky && risk.key === "incomplete_high_value_lead"
    ? "Synthetic address incomplete"
    : `${100 + sequence} Test Lane, Synthetic District`;

  return {
    id: `synthetic-call-${pad(sequence)}`,
    route: `/calls/synthetic-call-${pad(sequence)}`,
    time: callTime(index),
    organizationId: location.organizationId,
    locationId: location.locationId,
    agentId: location.agentId,
    agentVersion: location.agentVersion,
    promptVersion: location.promptVersion,
    customerName: caller,
    outcome: risk?.outcome ?? (index % 3 === 0 ? "lead_created" : "successful_booking"),
    sentiment: risk?.sentiment ?? (index % 5 === 0 ? "neutral" : "positive"),
    riskScore: risk?.riskScore ?? 12 + (index % 24),
    issueType: risk?.issueType ?? "none",
    needsReview: isRisky,
    transcript: [
      { speaker: "Caller", text: isRisky ? `Synthetic QA scenario: ${risk.key.replaceAll("_", " ")}.` : `I need help with a ${location.service}.` },
      { speaker: "Agent", text: isRisky ? "I captured the request for operational review." : "I collected the required details and completed the next step." },
    ],
    aiSummary: isRisky ? `${risk.title}. Synthetic record for queue behavior only.` : `Clean synthetic ${location.service} call with complete details.`,
    extractedFields: {
      callerName: caller,
      callerPhone: phone,
      serviceAddress: address,
      jobType: location.service.replaceAll(" ", "_"),
      urgency: index % 7 === 0 ? "urgent" : "normal",
      requestedAction: isRisky ? "operator_review" : "create_booking",
      bookingStatus: risk?.outcome ?? "successful_booking",
    },
  };
}

const syntheticCalls = Array.from({ length: 80 }, (_, index) => makeCall(index));

const syntheticCrmSyncAttempts: CrmSyncAttempt[] = syntheticCalls.map((call, index) => {
  const risk = expandedRiskScenarios[index];
  const location = volumeLocations[index % volumeLocations.length];
  const status = risk?.crmStatus ?? "synced";
  const externalCrmId = status === "synced" ? `SYN-CRM-${pad(index + 1)}` : undefined;

  return {
    id: `synthetic-crm-${pad(index + 1)}`,
    callId: call.id,
    expectedAction: call.outcome === "lead_created" || call.outcome === "callback_requested" ? "create_lead" : call.outcome === "no_booking" ? "no_action" : "create_booking",
    provider: location.provider,
    status,
    externalCrmId,
    errorCode: risk?.errorCode,
    retryable: risk?.retryable ?? false,
    rootCause: risk?.rootCause ?? "Synthetic CRM delivery confirmed.",
    payload: { synthetic: true, callId: call.id, locationId: call.locationId, customerPhone: call.extractedFields.callerPhone },
    response: { synthetic: true, status, externalCrmId: externalCrmId ?? null, errorCode: risk?.errorCode ?? null },
  };
});

const resolvedRiskIndexes = new Set([0, 3, 6, 9]);

const syntheticTickets: Ticket[] = expandedRiskScenarios.map((risk, index) => ({
  id: `SYN-TCK-${pad(index + 1)}`,
  callId: syntheticCalls[index].id,
  title: risk.title,
  status: resolvedRiskIndexes.has(index) ? "fixed" : index % 4 === 0 ? "in_progress" : "needs_review",
  severity: risk.riskScore >= 88 ? "critical" : risk.riskScore >= 75 ? "high" : "medium",
  owner: index % 3 === 0 ? "Ops QA" : index % 3 === 1 ? "CRM operations" : "Routing QA",
  rootCause: `${risk.rootCause} Synthetic incident; no customer data is present.`,
  recommendedFix: risk.recommendedFix,
  clientSafeExplanation: "This synthetic QA example demonstrates how the operations queue surfaces and tracks the issue.",
  revenueRisk: risk.riskScore >= 75 ? "high" : "medium",
}));

const syntheticConfigChanges: ConfigChange[] = [...resolvedRiskIndexes].map((index) => ({
  id: `SYN-CFG-${pad(index + 1)}`,
  ticketId: syntheticTickets[index].id,
  locationId: syntheticCalls[index].locationId,
  time: "2026-06-19T18:00:00.000Z",
  owner: "Ops QA",
  changeType: expandedRiskScenarios[index].issueType === "missing_mapping" ? "crm_mapping" : "routing",
  description: `Resolved synthetic ${expandedRiskScenarios[index].key.replaceAll("_", " ")} scenario.`,
}));

const syntheticTestRuns: TestRun[] = [...resolvedRiskIndexes].map((index) => ({
  id: `synthetic-run-${pad(index + 1)}`,
  scenarioId: expandedRiskScenarios[index].issueType === "missing_mapping" ? "scenario-urgent-roof-leak" : "scenario-existing-customer",
  locationId: syntheticCalls[index].locationId,
  relatedCallId: syntheticCalls[index].id,
  result: "passed",
  requiredFieldsCollected: true,
  correctEscalation: true,
  correctCrmPayload: true,
  promptVersion: syntheticCalls[index].promptVersion,
  configVersion: "synthetic_ops_volume_v1",
  notes: "Passing retest for an explicitly resolved synthetic incident.",
}));

export const syntheticOperationalVolume = {
  organizations: syntheticOrganizations,
  locations: syntheticLocations,
  calls: syntheticCalls,
  crmSyncAttempts: syntheticCrmSyncAttempts,
  tickets: syntheticTickets,
  configChanges: syntheticConfigChanges,
  testRuns: syntheticTestRuns,
};

export const syntheticIssueDistribution = Object.fromEntries(
  riskScenarios.map((scenario) => [scenario.key, scenario.count]),
);
