import { describe, expect, it } from "vitest";

import {
  housecallProSim,
  jobberSim,
  serviceTitanSim,
  type NormalizedBookingInput,
} from ".";

const completeBooking: NormalizedBookingInput = {
  callId: "call-1001",
  organizationId: "org-1",
  locationId: "location-1",
  callerName: "Maya Chen",
  callerPhone: "303-555-0101",
  serviceAddress: "1200 Market Street, Denver, CO",
  jobType: "roof_leak",
  jobTypeId: "job-type-42",
  urgency: "urgent",
  scheduledWindow: "2026-06-18T09:00:00-03:00/2026-06-18T11:00:00-03:00",
  businessUnitId: "business-unit-7",
  campaignId: "campaign-3",
};

describe("CRM adapters", () => {
  it("syncs a complete ServiceTitan booking", () => {
    expect(serviceTitanSim(completeBooking)).toMatchObject({
      provider: "ServiceTitanSim",
      status: "synced",
      expectedAction: "create_booking",
      externalCrmId: "st-call-1001",
      retryable: false,
    });
  });

  it("rejects a ServiceTitan booking without a job type ID", () => {
    const result = serviceTitanSim({
      ...completeBooking,
      jobTypeId: undefined,
    });

    expect(result).toMatchObject({
      provider: "ServiceTitanSim",
      status: "failed",
      errorCode: "INVALID_JOB_TYPE",
      retryable: false,
    });
  });

  it.each([
    ["businessUnitId", "MISSING_BUSINESS_UNIT"],
    ["campaignId", "MISSING_CAMPAIGN"],
    ["callerPhone", "MISSING_CLIENT_PHONE"],
    ["serviceAddress", "MISSING_PROPERTY_ADDRESS"],
  ] as const)(
    "rejects a ServiceTitan booking without %s",
    (field, errorCode) => {
      const result = serviceTitanSim({
        ...completeBooking,
        [field]: undefined,
      });

      expect(result).toMatchObject({
        status: "failed",
        errorCode,
        retryable: false,
      });
    },
  );

  it("syncs a complete Jobber booking", () => {
    expect(jobberSim(completeBooking)).toMatchObject({
      provider: "JobberSim",
      status: "synced",
      expectedAction: "create_booking",
      externalCrmId: "jobber-call-1001",
    });
  });

  it("rejects a Jobber booking without a caller phone", () => {
    const result = jobberSim({
      ...completeBooking,
      callerPhone: undefined,
    });

    expect(result).toMatchObject({
      status: "failed",
      errorCode: "MISSING_CLIENT_PHONE",
    });
  });

  it("rejects a Jobber booking without a service address", () => {
    const result = jobberSim({
      ...completeBooking,
      serviceAddress: undefined,
    });

    expect(result).toMatchObject({
      provider: "JobberSim",
      status: "failed",
      errorCode: "MISSING_PROPERTY_ADDRESS",
      retryable: false,
    });
  });

  it("syncs a complete Housecall Pro booking", () => {
    expect(housecallProSim(completeBooking)).toMatchObject({
      provider: "HousecallProSim",
      status: "synced",
      expectedAction: "create_booking",
      externalCrmId: "hcp-call-1001",
    });
  });

  it.each([
    ["callerPhone", "MISSING_CLIENT_PHONE"],
    ["serviceAddress", "MISSING_PROPERTY_ADDRESS"],
  ] as const)(
    "rejects a Housecall Pro booking without %s",
    (field, errorCode) => {
      const result = housecallProSim({
        ...completeBooking,
        [field]: undefined,
      });

      expect(result).toMatchObject({
        status: "failed",
        errorCode,
      });
    },
  );

  it("rejects a Housecall Pro booking without a scheduled window", () => {
    const result = housecallProSim({
      ...completeBooking,
      scheduledWindow: undefined,
    });

    expect(result).toMatchObject({
      provider: "HousecallProSim",
      status: "failed",
      errorCode: "MISSING_SCHEDULED_WINDOW",
      retryable: false,
    });
  });

  it("returns the same normalized result shape from every adapter", () => {
    const results = [
      serviceTitanSim(completeBooking),
      jobberSim(completeBooking),
      housecallProSim(completeBooking),
    ];
    const expectedKeys = [
      "errorCode",
      "expectedAction",
      "externalCrmId",
      "provider",
      "rawResponse",
      "retryable",
      "rootCause",
      "status",
    ];

    for (const result of results) {
      expect(Object.keys(result).sort()).toEqual(expectedKeys);
      expect(result.rawResponse).toEqual(expect.any(Object));
    }
  });
});
