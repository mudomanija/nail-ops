import type {
  CrmAdapterResult,
  NormalizedBookingInput,
} from "./types";

const provider = "JobberSim" as const;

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

export function jobberSim(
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
      "The booking is missing the Jobber property address.",
    );
  }

  const externalCrmId = `jobber-${input.callId}`;

  return {
    provider,
    status: "synced",
    expectedAction: "create_booking",
    externalCrmId,
    errorCode: undefined,
    retryable: false,
    rootCause: undefined,
    rawResponse: { accepted: true, requestId: externalCrmId },
  };
}
