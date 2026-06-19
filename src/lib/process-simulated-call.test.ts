import { describe, expect, it } from "vitest";

import {
  processSimulatedCall,
  type ProcessSimulatedCallInput,
} from "./process-simulated-call";

const completeCall: ProcessSimulatedCallInput = {
  callId: "call-2001",
  organizationId: "org-roofing",
  locationId: "location-denver",
  agentId: "agent-ava",
  agentVersion: "ava-2.1",
  promptVersion: "roofing-v4",
  crmProvider: "ServiceTitanSim",
  callerName: "Maya Chen",
  callerPhone: "303-555-0101",
  serviceAddress: "1200 Market Street, Denver, CO",
  jobType: "roof_leak",
  jobTypeId: "job-type-42",
  urgency: "urgent",
  leadQuality: "high",
  bookingStatus: "successful_booking",
  callerAskedForHuman: false,
  escalationHappened: false,
  scheduledWindow: "2026-06-18 09:00-11:00",
  businessUnitId: "business-unit-7",
  campaignId: "campaign-3",
  transcript: "Caller reported an urgent roof leak and booked a visit.",
  summary: "Urgent roof leak booked for the next morning.",
};

describe("processSimulatedCall", () => {
  it("creates no ticket for a clean booking with a successful CRM sync", () => {
    const result = processSimulatedCall(completeCall);

    expect(result.crmResult.status).toBe("synced");
    expect(result.classifierFinding).toMatchObject({
      needsReview: false,
      issueType: "none",
    });
    expect(result.ticketDraft).toBeUndefined();
    expect(result.incidentReportDraft).toBeUndefined();
  });

  it("creates a CRM mapping issue when ServiceTitan is missing jobTypeId", () => {
    const result = processSimulatedCall({
      ...completeCall,
      jobTypeId: undefined,
    });

    expect(result.crmResult).toMatchObject({
      provider: "ServiceTitanSim",
      status: "failed",
      errorCode: "INVALID_JOB_TYPE",
    });
    expect(result.classifierFinding).toMatchObject({
      needsReview: true,
      issueType: "crm_mapping_error",
      severity: "critical",
    });
    expect(result.ticketDraft).toMatchObject({
      callId: completeCall.callId,
      issueType: "crm_mapping_error",
      status: "needs_review",
    });
    expect(result.incidentReportDraft?.sections).toHaveLength(7);
  });

  it("creates an incomplete lead issue when Jobber is missing the service address", () => {
    const result = processSimulatedCall({
      ...completeCall,
      crmProvider: "JobberSim",
      serviceAddress: undefined,
    });

    expect(result.crmResult).toMatchObject({
      provider: "JobberSim",
      status: "failed",
      errorCode: "MISSING_PROPERTY_ADDRESS",
    });
    expect(result.classifierFinding).toMatchObject({
      needsReview: true,
      issueType: "incomplete_high_value_lead",
      severity: "high",
    });
    expect(result.ticketDraft).toBeDefined();
    expect(result.incidentReportDraft).toBeDefined();
  });

  it("creates an escalation issue when a human request was missed", () => {
    const result = processSimulatedCall({
      ...completeCall,
      crmProvider: "JobberSim",
      callerAskedForHuman: true,
      escalationHappened: false,
    });

    expect(result.classifierFinding).toMatchObject({
      needsReview: true,
      issueType: "escalation_missed",
      severity: "high",
    });
    expect(result.ticketDraft?.title).toContain("Escalation missed");
  });

  it("returns a stable workflow shape", () => {
    const result = processSimulatedCall({
      ...completeCall,
      jobTypeId: undefined,
    });

    expect(Object.keys(result)).toEqual([
      "callId",
      "crmResult",
      "classifierFinding",
      "ticketDraft",
      "incidentReportDraft",
    ]);
    expect(result.incidentReportDraft?.sections.map((section) => section.title)).toEqual([
      "What happened",
      "Evidence",
      "Root cause",
      "Fix",
      "Validation",
      "Client-safe response",
      "Prevention",
    ]);
  });
});
