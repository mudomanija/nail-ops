import {
  housecallProSim,
  jobberSim,
  serviceTitanSim,
  type CrmAdapterResult,
  type NormalizedBookingInput,
} from "./crm-adapters";
import type { IncidentReport } from "./incident-report";
import {
  classifyCallRisk,
  type CallRiskFinding,
} from "./qa-classifier";
import type { Call, CrmProvider, TranscriptTurn } from "./types";

export type ProcessSimulatedCallInput = {
  callId: string;
  organizationId: string;
  locationId: string;
  agentId: string;
  agentVersion: string;
  promptVersion: string;
  crmProvider: CrmProvider;
  callerName?: string;
  callerPhone?: string;
  serviceAddress?: string;
  jobType?: string;
  jobTypeId?: string;
  urgency?: "low" | "normal" | "urgent" | "emergency";
  leadQuality: "low" | "medium" | "high";
  bookingStatus: Call["outcome"];
  callerAskedForHuman: boolean;
  escalationHappened: boolean;
  scheduledWindow?: string;
  businessUnitId?: string;
  campaignId?: string;
  transcript?: string | TranscriptTurn[];
  summary?: string;
};

export type TicketDraft = {
  callId: string;
  organizationId: string;
  locationId: string;
  agentId: string;
  agentVersion: string;
  promptVersion: string;
  title: string;
  status: "needs_review";
  issueType: Exclude<CallRiskFinding["issueType"], "none">;
  severity: Exclude<CallRiskFinding["severity"], "none">;
  rootCause: string;
  recommendedFix: string;
  clientSafeExplanation: string;
};

export type ProcessSimulatedCallResult = {
  callId: string;
  crmResult: CrmAdapterResult;
  classifierFinding: CallRiskFinding;
  ticketDraft: TicketDraft | undefined;
  incidentReportDraft: IncidentReport | undefined;
};

function runCrmAdapter(
  provider: CrmProvider,
  booking: NormalizedBookingInput,
): CrmAdapterResult {
  // Keep provider selection in one obvious place as more adapters are added.
  switch (provider) {
    case "ServiceTitanSim":
      return serviceTitanSim(booking);
    case "JobberSim":
      return jobberSim(booking);
    case "HousecallProSim":
      return housecallProSim(booking);
  }
}

function titleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function sentenceCase(value: string) {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function createTicketDraft(
  input: ProcessSimulatedCallInput,
  finding: CallRiskFinding,
): TicketDraft | undefined {
  if (
    !finding.needsReview ||
    finding.issueType === "none" ||
    finding.severity === "none"
  ) {
    return undefined;
  }

  return {
    callId: input.callId,
    organizationId: input.organizationId,
    locationId: input.locationId,
    agentId: input.agentId,
    agentVersion: input.agentVersion,
    promptVersion: input.promptVersion,
    title: `${sentenceCase(finding.issueType)} on call ${input.callId}`,
    status: "needs_review",
    issueType: finding.issueType,
    severity: finding.severity,
    rootCause: finding.rootCause,
    recommendedFix: finding.recommendedFix,
    clientSafeExplanation: finding.clientSafeExplanation,
  };
}

function transcriptEvidence(input: ProcessSimulatedCallInput) {
  if (input.summary) {
    return `Call summary: ${input.summary}`;
  }

  if (typeof input.transcript === "string") {
    return `Transcript: ${input.transcript}`;
  }

  if (input.transcript && input.transcript.length > 0) {
    const transcript = input.transcript
      .map((turn) => `${turn.speaker}: ${turn.text}`)
      .join(" ");
    return `Transcript: ${transcript}`;
  }

  return "No transcript or summary was supplied for this simulation.";
}

function createIncidentReportDraft(
  input: ProcessSimulatedCallInput,
  crmResult: CrmAdapterResult,
  ticketDraft: TicketDraft,
): IncidentReport {
  const crmError = crmResult.errorCode ?? "no CRM error code";

  return {
    badge: "Draft for operator review",
    sections: [
      {
        title: "What happened",
        body: `Call ${input.callId} finished as ${titleCase(input.bookingStatus)}, and the ${crmResult.provider} sync finished as ${titleCase(crmResult.status)}.`,
      },
      {
        title: "Evidence",
        body: `${transcriptEvidence(input)} CRM error: ${crmError}. Adapter detail: ${crmResult.rootCause ?? "No adapter error detail was returned."}`,
      },
      {
        title: "Root cause",
        body: ticketDraft.rootCause,
      },
      {
        title: "Fix",
        body: ticketDraft.recommendedFix,
      },
      {
        title: "Validation",
        body: "Retry the CRM sync and rerun the same call scenario. Confirm the CRM accepts the record and the classifier no longer needs review.",
      },
      {
        title: "Client-safe response",
        body: ticketDraft.clientSafeExplanation,
      },
      {
        title: "Prevention",
        body: `Keep this scenario in regression coverage for location ${input.locationId}, agent ${input.agentVersion}, and prompt ${input.promptVersion}.`,
      },
    ],
  };
}

export function processSimulatedCall(
  input: ProcessSimulatedCallInput,
): ProcessSimulatedCallResult {
  // 1. Normalize the call fields into the one shape every CRM adapter accepts.
  const normalizedBooking: NormalizedBookingInput = {
    callId: input.callId,
    organizationId: input.organizationId,
    locationId: input.locationId,
    callerName: input.callerName,
    callerPhone: input.callerPhone,
    serviceAddress: input.serviceAddress,
    jobType: input.jobType,
    jobTypeId: input.jobTypeId,
    urgency: input.urgency,
    scheduledWindow: input.scheduledWindow,
    businessUnitId: input.businessUnitId,
    campaignId: input.campaignId,
  };

  // 2. Simulate the external CRM result without making a network call.
  const crmResult = runCrmAdapter(input.crmProvider, normalizedBooking);

  // 3. Combine the call outcome and CRM result into one operator finding.
  const classifierFinding = classifyCallRisk({
    call: {
      outcome: input.bookingStatus,
      extractedFields: {
        callerName: input.callerName,
        callerPhone: input.callerPhone,
        serviceAddress: input.serviceAddress,
        jobType: input.jobType,
        urgency: input.urgency,
        bookingStatus: input.bookingStatus,
      },
    },
    crmSync: {
      status: crmResult.status,
      errorCode: crmResult.errorCode,
    },
    callerAskedForHuman: input.callerAskedForHuman,
    escalationHappened: input.escalationHappened,
    leadQuality: input.leadQuality,
  });

  // 4. Draft operator artifacts only when a supported risk rule fires.
  const ticketDraft = createTicketDraft(input, classifierFinding);
  const incidentReportDraft = ticketDraft
    ? createIncidentReportDraft(input, crmResult, ticketDraft)
    : undefined;

  return {
    callId: input.callId,
    crmResult,
    classifierFinding,
    ticketDraft,
    incidentReportDraft,
  };
}
