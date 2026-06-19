import { describe, expect, it } from "vitest";

import { processSimulatedCall } from "./process-simulated-call";
import { normalizeRetellCallAnalyzed } from "./retell-normalizer";

const basePayload = {
  event: "call_analyzed",
  call: {
    call_id: "retell_test_123",
    transcript:
      "Caller Mike Johnson reported an emergency roof leak at 123 Pine St.",
    call_analysis: {
      call_summary:
        "Mike Johnson called about an emergency roof leak and booked service.",
      custom_analysis_data: {
        caller_name: "Mike Johnson",
        caller_phone: "555-0104",
        service_address: "123 Pine St, Denver, CO",
        job_type: "roof_leak",
        urgency: "emergency",
        lead_quality: "high",
        booking_status: "booked",
        human_requested: false,
        pricing_question: false,
        out_of_area: false,
      },
    },
  },
};

describe("normalizeRetellCallAnalyzed", () => {
  it("normalizes a call_analyzed payload into processSimulatedCall input", () => {
    const result = normalizeRetellCallAnalyzed({
      ...basePayload,
      call: {
        ...basePayload.call,
        call_analysis: {
          ...basePayload.call.call_analysis,
          custom_analysis_data: {
            ...basePayload.call.call_analysis.custom_analysis_data,
            job_type: "repair",
            job_type_id: "job_type_repair",
          },
        },
      },
    });

    expect(result).toMatchObject({
      callId: "retell_test_123",
      organizationId: "org-front-range-roofing",
      locationId: "loc-front-range-denver",
      agentId: "agent-ava",
      agentVersion: "v1.3",
      promptVersion: "roofing_prompt_v4",
      crmProvider: "ServiceTitanSim",
      callerName: "Mike Johnson",
      callerPhone: "555-0104",
      serviceAddress: "123 Pine St, Denver, CO",
      jobType: "repair",
      jobTypeId: "job_type_repair",
      urgency: "emergency",
      leadQuality: "high",
      bookingStatus: "successful_booking",
      callerAskedForHuman: false,
      escalationHappened: false,
      businessUnitId: "bu_roofing_denver",
      campaignId: "campaign_emergency_roofing",
      transcript:
        "Caller Mike Johnson reported an emergency roof leak at 123 Pine St.",
      summary:
        "Mike Johnson called about an emergency roof leak and booked service.",
      pricingQuestion: false,
      outOfArea: false,
    });

    expect(processSimulatedCall(result).crmResult.status).toBe("synced");
  });

  it("uses safe defaults when custom analysis data is missing", () => {
    const result = normalizeRetellCallAnalyzed({
      event: "call_analyzed",
      call: {
        call_id: "retell_missing_custom",
        transcript: "Caller asked for help with a roofing issue.",
        call_analysis: {
          call_summary: "Caller needs a roofing follow-up.",
        },
      },
    });

    expect(result).toMatchObject({
      callId: "retell_missing_custom",
      organizationId: "org-front-range-roofing",
      locationId: "loc-front-range-denver",
      crmProvider: "ServiceTitanSim",
      urgency: "normal",
      leadQuality: "medium",
      bookingStatus: "lead_created",
      callerAskedForHuman: false,
      pricingQuestion: false,
      outOfArea: false,
    });
    expect(result.callerName).toBeUndefined();
    expect(result.jobType).toBeUndefined();
  });

  it("keeps roof_leak as the normalized jobType while allowing jobTypeId to be omitted", () => {
    const result = normalizeRetellCallAnalyzed(basePayload);

    expect(result.jobType).toBe("roof_leak");
    expect(result.jobTypeId).toBeUndefined();

    const workflowResult = processSimulatedCall(result);

    expect(workflowResult.crmResult).toMatchObject({
      provider: "ServiceTitanSim",
      status: "failed",
      errorCode: "INVALID_JOB_TYPE",
    });
  });

  it("throws a safe error for unsupported Retell events", () => {
    expect(() =>
      normalizeRetellCallAnalyzed({
        ...basePayload,
        event: "call_started",
      }),
    ).toThrow("Unsupported Retell event. Expected call_analyzed.");
  });
});
