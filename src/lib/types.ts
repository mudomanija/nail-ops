export type CrmProvider = "ServiceTitanSim" | "JobberSim" | "HousecallProSim";

export type Organization = {
  id: string;
  name: string;
  type: "SMB" | "franchise" | "mid-market";
  crmProvider: CrmProvider;
};

export type Location = {
  id: string;
  organizationId: string;
  name: string;
  phoneNumber: string;
  agentId: string;
  promptVersion: string;
  crmProvider: CrmProvider;
  crmLocationId: string;
  bookingEnabled: boolean;
  transferNumber: string;
  mappingStatus: "ready" | "partial" | "missing_mapping";
  lastTestResult: "passed" | "failed" | "needs_review";
  goLiveStatus: "live" | "blocked" | "watching";
};

export type Agent = {
  id: string;
  name: string;
  version: string;
  specialty: string;
};

export type TranscriptTurn = {
  speaker: "Agent" | "Caller";
  text: string;
};

export type ExtractedFields = {
  callerName?: string;
  callerPhone?: string;
  serviceAddress?: string;
  jobType?: string;
  urgency?: "low" | "normal" | "urgent" | "emergency";
  requestedAction?: string;
  bookingStatus?: string;
};

export type Call = {
  id: string;
  route?: string;
  time: string;
  organizationId: string;
  locationId: string;
  agentId: string;
  agentVersion: string;
  promptVersion: string;
  customerName: string;
  outcome:
    | "successful_booking"
    | "lead_created"
    | "callback_requested"
    | "transferred"
    | "needs_review"
    | "no_booking";
  sentiment: "positive" | "neutral" | "negative";
  riskScore: number;
  issueType:
    | "none"
    | "missing_mapping"
    | "crm_sync_failed"
    | "caller_asked_for_human"
    | "incomplete_address"
    | "out_of_area"
    | "below_minimum_job_size"
    | "pricing_question"
    | "transfer_failed";
  needsReview: boolean;
  transcript: TranscriptTurn[];
  aiSummary: string;
  extractedFields: ExtractedFields;
};

export type CrmSyncAttempt = {
  id: string;
  callId: string;
  expectedAction: "create_booking" | "create_lead" | "create_task" | "no_action";
  provider: CrmProvider;
  status: "synced" | "failed" | "retry_queued" | "blocked";
  externalCrmId?: string;
  errorCode?: string;
  retryable: boolean;
  rootCause: string;
  payload: Record<string, unknown>;
  response: Record<string, unknown>;
};

export type Ticket = {
  id: string;
  callId: string;
  title: string;
  status: "needs_review" | "in_progress" | "fixed" | "closed";
  severity: "low" | "medium" | "high" | "critical";
  owner: string;
  rootCause: string;
  recommendedFix: string;
  clientSafeExplanation: string;
  revenueRisk: "low" | "medium" | "high";
};

export type ConfigChange = {
  id: string;
  ticketId: string;
  locationId: string;
  time: string;
  owner: string;
  changeType: "crm_mapping" | "routing" | "prompt_rule" | "booking_rule";
  description: string;
};

export type TestScenario = {
  id: string;
  name: string;
  description: string;
  requiredFields: string[];
};

export type TestRun = {
  id: string;
  scenarioId: string;
  locationId: string;
  relatedCallId?: string;
  result: "passed" | "failed" | "needs_review";
  requiredFieldsCollected: boolean;
  correctEscalation: boolean;
  correctCrmPayload: boolean;
  promptVersion: string;
  configVersion: string;
  notes: string;
};
