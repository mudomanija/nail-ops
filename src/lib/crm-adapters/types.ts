import type { CrmProvider } from "../types";

export type NormalizedBookingInput = {
  callId: string;
  organizationId: string;
  locationId: string;
  callerName?: string;
  callerPhone?: string;
  serviceAddress?: string;
  jobType?: string;
  jobTypeId?: string;
  urgency?: "low" | "normal" | "urgent" | "emergency";
  scheduledWindow?: string;
  businessUnitId?: string;
  campaignId?: string;
};

export type CrmAdapterResult = {
  provider: CrmProvider;
  status: "synced" | "failed";
  expectedAction: "create_booking";
  externalCrmId?: string;
  errorCode?: string;
  retryable: boolean;
  rootCause?: string;
  rawResponse: Record<string, unknown>;
};

export type CrmAdapter = (
  input: NormalizedBookingInput,
) => CrmAdapterResult;
