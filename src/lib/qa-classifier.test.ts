import { describe, expect, it } from "vitest";

import { classifyCallRisk } from "./qa-classifier";

describe("classifyCallRisk", () => {
  it("flags a successful booking when the CRM sync fails", () => {
    const result = classifyCallRisk({
      call: {
        outcome: "successful_booking",
        extractedFields: {
          callerPhone: "303-555-0199",
          serviceAddress: "4187 Wyandot Street, Denver, CO",
        },
      },
      crmSync: {
        status: "failed",
      },
    });

    expect(result).toMatchObject({
      needsReview: true,
      issueType: "silent_crm_failure",
      severity: "critical",
    });
  });

  it("identifies an invalid job type as a missing CRM mapping", () => {
    const result = classifyCallRisk({
      call: {
        outcome: "lead_created",
        extractedFields: { jobType: "roof_leak" },
      },
      crmSync: {
        status: "failed",
        errorCode: "INVALID_JOB_TYPE",
      },
    });

    expect(result).toMatchObject({
      needsReview: true,
      issueType: "crm_mapping_error",
      severity: "high",
    });
    expect(result.rootCause).toContain("job-type mapping");
  });

  it("flags a caller's unanswered request for a human", () => {
    const result = classifyCallRisk({
      call: {
        outcome: "no_booking",
        extractedFields: {},
      },
      callerAskedForHuman: true,
      escalationHappened: false,
    });

    expect(result).toMatchObject({
      needsReview: true,
      issueType: "escalation_missed",
      severity: "high",
    });
  });

  it("flags a high-quality lead with missing contact details", () => {
    const result = classifyCallRisk({
      call: {
        outcome: "lead_created",
        extractedFields: {
          callerPhone: "303-555-0114",
        },
      },
      leadQuality: "high",
    });

    expect(result).toMatchObject({
      needsReview: true,
      issueType: "incomplete_high_value_lead",
      severity: "high",
    });
    expect(result.rootCause).toContain("service address");
  });

  it("does not flag a clean booking with a successful CRM sync", () => {
    const result = classifyCallRisk({
      call: {
        outcome: "successful_booking",
        extractedFields: {
          callerPhone: "303-555-0177",
          serviceAddress: "8200 S Quebec Street, Centennial, CO",
        },
      },
      crmSync: {
        status: "synced",
      },
      leadQuality: "high",
    });

    expect(result).toEqual({
      needsReview: false,
      issueType: "none",
      severity: "none",
      rootCause: "No supported risk rule was triggered.",
      recommendedFix: "No action is required.",
      clientSafeExplanation: "The call and CRM activity completed as expected.",
    });
  });
});
