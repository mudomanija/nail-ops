import type {
  Agent,
  Call,
  ConfigChange,
  CrmSyncAttempt,
  Location,
  Organization,
  TestRun,
  TestScenario,
  Ticket,
} from "./types";

export type IncidentReportSection = {
  title: string;
  body: string;
};

export type IncidentReport = {
  badge: string;
  sections: IncidentReportSection[];
};

type IncidentReportInput = {
  call: Call;
  crmSyncAttempt: CrmSyncAttempt;
  ticket: Ticket;
  configChange?: ConfigChange;
  testRun?: TestRun;
  testScenario?: TestScenario;
  organization?: Organization;
  location?: Location;
  agent?: Agent;
};

function titleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function fallback(value: string | undefined, fallbackValue: string) {
  return value && value.length > 0 ? value : fallbackValue;
}

export function buildIncidentReport({
  call,
  crmSyncAttempt,
  ticket,
  configChange,
  testRun,
  testScenario,
  organization,
  location,
  agent,
}: IncidentReportInput): IncidentReport {
  const clientName = organization?.name ?? "the client";
  const locationName = location?.name ?? "the affected location";
  const agentName = agent?.name ?? "the agent";
  const jobType = fallback(call.extractedFields.jobType, "the requested job type");
  const crmError = crmSyncAttempt.errorCode ?? "no CRM error code";
  const testResult = testRun ? titleCase(testRun.result) : "Not run";
  const scenarioName = testScenario?.name ?? "the related regression scenario";
  const configDetail = configChange?.description ?? ticket.recommendedFix;

  return {
    badge: "Ready for support/client",
    sections: [
      {
        title: "What happened",
        body: `${clientName} received a ${locationName} call at ${call.time}. ${agentName} captured the caller details and marked the outcome as ${titleCase(call.outcome)}, but the ${crmSyncAttempt.provider} sync finished as ${titleCase(crmSyncAttempt.status)}.`,
      },
      {
        title: "Evidence",
        body: `Call ${call.id} collected ${fallback(call.extractedFields.callerName, call.customerName)}, ${fallback(call.extractedFields.callerPhone, "no phone")}, and ${fallback(call.extractedFields.serviceAddress, "no service address")}. The CRM action was ${crmSyncAttempt.expectedAction}, the error code was ${crmError}, and ticket ${ticket.id} was opened as ${titleCase(ticket.severity)} severity.`,
      },
      {
        title: "Root cause",
        body: ticket.rootCause,
      },
      {
        title: "Fix",
        body: configDetail,
      },
      {
        title: "Validation",
        body: `${scenarioName} retest result: ${testResult}. ${testRun?.notes ?? "No retest evidence is linked yet."}`,
      },
      {
        title: "Client-safe response",
        body: ticket.clientSafeExplanation,
      },
      {
        title: "Prevention",
        body: `Keep ${jobType} covered in regression testing for ${locationName} before future prompt or CRM mapping changes go live.`,
      },
    ],
  };
}
