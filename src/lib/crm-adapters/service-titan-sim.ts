import type {
  CrmAdapterResult,
  NormalizedBookingInput,
} from "./types";

const provider = "ServiceTitanSim" as const;

function failedResult(
  errorCode: string,
  rootCause: string,
): CrmAdapterResult {
  return {
    provider,
    status: "failed",
    expectedAction: "create_booking",
    externalCrmId: undefined,
    errorCode,
    retryable: false,
    rootCause,
    rawResponse: { accepted: false, errorCode },
  };
}

export function serviceTitanSim(
  input: NormalizedBookingInput,
): CrmAdapterResult {
  if (!input.jobTypeId) {
    return failedResult(
      "INVALID_JOB_TYPE",
      "The location is missing the ServiceTitan job type mapping.",
    );
  }

  if (!input.businessUnitId) {
    return failedResult(
      "MISSING_BUSINESS_UNIT",
      "The booking is missing a ServiceTitan business unit ID.",
    );
  }

  if (!input.campaignId) {
    return failedResult(
      "MISSING_CAMPAIGN",
      "The booking is missing a ServiceTitan campaign ID.",
    );
  }

  if (!input.callerPhone) {
    return failedResult(
      "MISSING_CLIENT_PHONE",
      "The booking is missing the caller phone number.",
    );
  }

  if (!input.serviceAddress) {
    return failedResult(
      "MISSING_PROPERTY_ADDRESS",
      "The booking is missing the service address.",
    );
  }

  const externalCrmId = `st-${input.callId}`;

  return {
    provider,
    status: "synced",
    expectedAction: "create_booking",
    externalCrmId,
    errorCode: undefined,
    retryable: false,
    rootCause: undefined,
    rawResponse: { accepted: true, bookingId: externalCrmId },
  };
}
