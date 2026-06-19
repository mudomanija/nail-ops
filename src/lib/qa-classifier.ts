import type { Call, CrmSyncAttempt } from "./types";

export type CallRiskInput = {
  call: Pick<Call, "outcome" | "extractedFields">;
  crmSync?: Pick<CrmSyncAttempt, "status" | "errorCode">;
  callerAskedForHuman?: boolean;
  escalationHappened?: boolean;
  leadQuality?: "low" | "medium" | "high";
};

export type CallRiskFinding = {
  needsReview: boolean;
  issueType:
    | "none"
    | "silent_crm_failure"
    | "crm_mapping_error"
    | "escalation_missed"
    | "incomplete_high_value_lead";
  severity: "none" | "medium" | "high" | "critical";
  rootCause: string;
  recommendedFix: string;
  clientSafeExplanation: string;
};

export function classifyCallRisk(input: CallRiskInput): CallRiskFinding {
  // A known error is more actionable than the generic CRM failure rule below.
  if (input.crmSync?.errorCode === "INVALID_JOB_TYPE") {
    const bookingWasLost = input.call.outcome === "successful_booking";

    return {
      needsReview: true,
      issueType: "crm_mapping_error",
      severity: bookingWasLost ? "critical" : "high",
      rootCause: "The location is missing the job-type mapping required by the CRM.",
      recommendedFix: "Add the location-specific job-type mapping, then retry and retest the CRM sync.",
      clientSafeExplanation: "The CRM could not recognize the selected service type, so the location setup needs a mapping update.",
    };
  }

  if (input.callerAskedForHuman && !input.escalationHappened) {
    return {
      needsReview: true,
      issueType: "escalation_missed",
      severity: "high",
      rootCause: "The caller asked for a human, but no escalation or transfer was completed.",
      recommendedFix: "Review the escalation path and transfer configuration, then retest a human-request scenario.",
      clientSafeExplanation: "The caller requested a team member, but the handoff did not complete as expected.",
    };
  }

  if (input.leadQuality === "high") {
    const missingFields = [
      !input.call.extractedFields.serviceAddress && "service address",
      !input.call.extractedFields.callerPhone && "phone number",
    ].filter((field): field is string => Boolean(field));

    if (missingFields.length > 0) {
      return {
        needsReview: true,
        issueType: "incomplete_high_value_lead",
        severity: "high",
        rootCause: `A high-quality lead is missing: ${missingFields.join(" and ")}.`,
        recommendedFix: "Contact the caller to collect the missing details, then update the CRM record.",
        clientSafeExplanation: "A promising lead was captured, but key contact details are incomplete and need follow-up.",
      };
    }
  }

  if (
    input.call.outcome === "successful_booking" &&
    input.crmSync?.status !== "synced"
  ) {
    return {
      needsReview: true,
      issueType: "silent_crm_failure",
      severity: "critical",
      rootCause: "The call was marked booked, but the CRM did not confirm the booking.",
      recommendedFix: "Inspect the CRM error, correct the failed sync, and confirm the booking in the CRM.",
      clientSafeExplanation: "The call completed successfully, but the booking did not reach the CRM and needs attention.",
    };
  }

  return {
    needsReview: false,
    issueType: "none",
    severity: "none",
    rootCause: "No supported risk rule was triggered.",
    recommendedFix: "No action is required.",
    clientSafeExplanation: "The call and CRM activity completed as expected.",
  };
}
