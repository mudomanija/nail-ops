"use client";

import Link from "next/link";
import {
  PageHeader,
  RecordFields,
  RecordItem,
  RecordList,
  SectionPanel,
  StatusBadge,
} from "@/components/ui";
import type { Call, CrmSyncAttempt } from "@/lib/types";
import { api } from "../../../convex/_generated/api";
import { useQuery } from "convex/react";

function titleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function crmStatusBadge(attempt?: CrmSyncAttempt) {
  if (!attempt) {
    return <StatusBadge tone="neutral">No CRM action</StatusBadge>;
  }

  if (attempt.status === "synced") {
    return <StatusBadge tone="success">Synced</StatusBadge>;
  }

  if (attempt.status === "retry_queued") {
    return <StatusBadge tone="warning">Retry queued</StatusBadge>;
  }

  return <StatusBadge tone="danger">CRM failed</StatusBadge>;
}

function issueCell(call: Call) {
  const label = titleCase(call.issueType);

  return (
    <Link
      href={`/calls/${encodeURIComponent(call.id)}`}
      className="font-semibold text-[#a64b2a] underline decoration-[#c99072] underline-offset-4 hover:text-[#7e351f]"
    >
      {label}
    </Link>
  );
}

export default function CallsPage() {
  const calls = useQuery(api.opsData.listCalls);
  const organizations = useQuery(api.opsData.listOrganizations);
  const locations = useQuery(api.opsData.listLocations);
  const agents = useQuery(api.opsData.listAgents);
  const crmSyncAttempts = useQuery(api.opsData.listCrmSyncAttempts);

  const isLoading =
    calls === undefined ||
    organizations === undefined ||
    locations === undefined ||
    agents === undefined ||
    crmSyncAttempts === undefined;

  const organizationsById = new Map(
    organizations?.map((organization) => [organization.id, organization]),
  );
  const locationsById = new Map(
    locations?.map((location) => [location.id, location]),
  );
  const agentsById = new Map(agents?.map((agent) => [agent.id, agent]));
  const crmSyncAttemptsByCallId = new Map(
    crmSyncAttempts?.map((attempt) => [attempt.callId, attempt]),
  );
  const sortedCalls = [...(calls ?? [])].sort((a, b) =>
    a.time.localeCompare(b.time),
  );

  return (
    <>
      <PageHeader
        title="Review Queue"
        description="What happened, why it needs review, the business risk, and the next operator action."
        eyebrow="Human attention"
        action={
          <StatusBadge tone="neutral">
            {isLoading ? "Loading calls" : `${sortedCalls.length} calls`}
          </StatusBadge>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-[#c99072] bg-[#f8f2e9] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="danger">Pinned Incident</StatusBadge>
            <StatusBadge tone="neutral">Synthetic demo</StatusBadge>
            <code className="mono-value text-[#6f665d]">INVALID_JOB_TYPE</code>
          </div>
          <p className="mt-2 text-sm font-semibold text-[#292521]">
            Front Range Roofing / Denver · CRM rejected expected booking
          </p>
        </div>
        <Link
          href="/calls/demo-roof-leak"
          className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-[#a64b2a] underline decoration-[#c99072] underline-offset-4 hover:text-[#7e351f]"
        >
          Open Incident Report
        </Link>
      </div>

      <SectionPanel title="Calls needing review" eyebrow="Pinned incident appears first">
        {isLoading ? (
          <div className="rounded-lg border border-[#d8ccbd] bg-[#f8f2e9] px-4 py-8 text-center text-sm text-[#6f665d]">
            Loading calls from Convex...
          </div>
        ) : sortedCalls.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#c4b6a6] bg-[#f8f2e9] px-4 py-8 text-center">
            <p className="text-sm font-medium text-[#3f3934]">
              No calls found
            </p>
            <p className="mt-1 text-sm text-[#6f665d]">
              Seed or process call data to populate the review queue.
            </p>
          </div>
        ) : (
          <RecordList>
            {sortedCalls
              .sort((a, b) => Number(b.id === "demo-roof-leak") - Number(a.id === "demo-roof-leak"))
              .map((call) => {
              const organization = organizationsById.get(call.organizationId);
              const location = locationsById.get(call.locationId);
              const agent = agentsById.get(call.agentId);
              const crmAttempt = crmSyncAttemptsByCallId.get(call.id);
              const nextAction = call.id === "demo-roof-leak"
                ? "Open Incident Report"
                : call.needsReview
                  ? "Review call and linked records"
                  : `No action · ${agent?.name ?? "agent"}`;

              return (
                <RecordItem
                  key={call.id}
                  title={`${organization?.name ?? "Unknown client"} / ${location?.name ?? "Unknown location"}`}
                  subtitle={issueCell(call)}
                  meta={<code className="mono-value text-[#6f665d]">{call.time} · {call.id}</code>}
                  status={
                    <>
                      <StatusBadge tone={call.riskScore >= 80 ? "danger" : call.needsReview ? "warning" : "neutral"}>
                        {call.riskScore >= 80 ? "High risk" : call.needsReview ? "Needs review" : "Low risk"} · {call.riskScore}
                      </StatusBadge>
                      {crmStatusBadge(crmAttempt)}
                    </>
                  }
                >
                  <RecordFields
                    items={[
                      { label: "Issue", value: titleCase(call.issueType), emphasis: true },
                      { label: "Severity", value: call.riskScore >= 80 ? "High" : call.needsReview ? "Review" : "Low" },
                      { label: "CRM delivery", value: crmAttempt ? titleCase(crmAttempt.status) : "No CRM action" },
                      { label: "Business risk", value: `Risk score ${call.riskScore}` },
                      { label: "Next action", value: nextAction, wide: true, emphasis: call.needsReview || call.id === "demo-roof-leak" },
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
