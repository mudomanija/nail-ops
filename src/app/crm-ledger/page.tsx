"use client";

import {
  PageHeader,
  RecordFields,
  RecordItem,
  RecordList,
  SectionPanel,
  StatusBadge,
} from "@/components/ui";
import type { CrmSyncAttempt } from "@/lib/types";
import { api } from "../../../convex/_generated/api";
import { useQuery } from "convex/react";

function titleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function statusBadge(attempt: CrmSyncAttempt) {
  if (attempt.status === "synced") {
    return <StatusBadge tone="success">Synced</StatusBadge>;
  }

  if (attempt.status === "retry_queued") {
    return <StatusBadge tone="warning">Retry queued</StatusBadge>;
  }

  if (attempt.status === "blocked") {
    return <StatusBadge tone="warning">Blocked</StatusBadge>;
  }

  return <StatusBadge tone="danger">Failed</StatusBadge>;
}

export default function CrmLedgerPage() {
  const crmSyncAttempts = useQuery(api.opsData.listCrmSyncAttempts);
  const calls = useQuery(api.opsData.listCalls);
  const organizations = useQuery(api.opsData.listOrganizations);
  const locations = useQuery(api.opsData.listLocations);

  const isLoading =
    crmSyncAttempts === undefined ||
    calls === undefined ||
    organizations === undefined ||
    locations === undefined;

  const callsById = new Map(calls?.map((call) => [call.id, call]));
  const organizationsById = new Map(
    organizations?.map((organization) => [organization.id, organization]),
  );
  const locationsById = new Map(
    locations?.map((location) => [location.id, location]),
  );

  return (
    <>
      <PageHeader
        title="CRM Delivery Ledger"
        description="This is the dangerous layer: calls that looked successful but did not create the expected business record."
        eyebrow="Reconciliation"
        action={<StatusBadge tone="danger">Delivery failures visible</StatusBadge>}
      />

      <SectionPanel title="Business record reconciliation" eyebrow="Call outcome vs provider response">
        {isLoading ? (
          <div className="rounded-lg border border-[#d8ccbd] bg-[#f8f2e9] px-4 py-8 text-center text-sm text-[#6f665d]">
            Loading CRM sync attempts...
          </div>
        ) : crmSyncAttempts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#c4b6a6] bg-[#f8f2e9] px-4 py-8 text-center">
            <p className="text-sm font-medium text-[#3f3934]">
              No CRM sync attempts yet
            </p>
            <p className="mt-1 text-sm text-[#6f665d]">
              Seed or process call data to populate this ledger.
            </p>
          </div>
        ) : (
          <RecordList>
            {crmSyncAttempts.map((attempt) => {
              const call = callsById.get(attempt.callId);
              const organization = call
                ? organizationsById.get(call.organizationId)
                : undefined;
              const location = call
                ? locationsById.get(call.locationId)
                : undefined;

              return (
                <RecordItem
                  key={attempt.id}
                  title={`${organization?.name ?? "Unknown client"} / ${location?.name ?? "Unknown location"}`}
                  subtitle={call ? titleCase(call.outcome) : "Unknown call outcome"}
                  meta={<code className="mono-value text-[#6f665d]">{attempt.callId}</code>}
                  status={statusBadge(attempt)}
                >
                  <RecordFields
                    items={[
                      { label: "Call outcome", value: call ? titleCase(call.outcome) : "Unknown" },
                      { label: "Expected CRM action", value: titleCase(attempt.expectedAction), mono: true },
                      { label: "Provider", value: attempt.provider },
                      { label: "Retryable", value: attempt.retryable ? "Yes" : "No" },
                      { label: "External ID", value: attempt.externalCrmId ?? "none", mono: true },
                      { label: "Error code", value: attempt.errorCode ?? "none", mono: true, emphasis: Boolean(attempt.errorCode) },
                      { label: "Delivery status", value: titleCase(attempt.status), emphasis: true },
                      { label: "Root cause", value: attempt.rootCause, wide: true, emphasis: attempt.status !== "synced" },
                    ]}
                  />
                </RecordItem>
              );
            })}
          </RecordList>
        )}
      </SectionPanel>
    </>
  );
}
