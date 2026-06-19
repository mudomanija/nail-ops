import type {
  CrmAdapterResult,
  NormalizedBookingInput,
} from "./types";

const provider = "HousecallProSim" as const;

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

export function housecallProSim(
  input: NormalizedBookingInput,
): CrmAdapterResult {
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

  if (!input.scheduledWindow) {
    return failedResult(
      "MISSING_SCHEDULED_WINDOW",
      "The booking is missing the Housecall Pro scheduled window.",
    );
  }

  const externalCrmId = `hcp-${input.callId}`;

  return {
    provider,
    status: "synced",
    expectedAction: "create_booking",
    externalCrmId,
    errorCode: undefined,
    retryable: false,
    rootCause: undefined,
    rawResponse: { accepted: true, jobId: externalCrmId },
  };
}
