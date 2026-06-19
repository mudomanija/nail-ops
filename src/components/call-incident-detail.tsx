"use client";

import Link from "next/link";
import { DataTable, PageHeader, SectionPanel, StatusBadge } from "@/components/ui";
import {
  demoCall as mockDemoCall,
  demoConfigChanges as mockDemoConfigChanges,
  demoCrmSyncAttempt as mockDemoCrmSyncAttempt,
  demoTestRuns as mockDemoTestRuns,
  demoTicket as mockDemoTicket,
  getAgent,
  getLocation,
  getOrganization,
  testScenarios,
} from "@/lib/mock-data";
import type { ConfigChange, TranscriptTurn } from "@/lib/types";
import { api } from "../../convex/_generated/api";
import { useQuery } from "convex/react";

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-[#443e38] bg-[#292521] p-4 text-xs leading-6 text-[#f4efe6]">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function DetailGrid({
  items,
}: {
  items: { label: string; value: React.ReactNode }[];
}) {
  return (
    <dl className="grid gap-px overflow-hidden rounded-md border border-[#d8ccbd] bg-[#d8ccbd] sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="bg-[#fffcf7] p-3">
          <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a6f65]">
            {item.label}
          </dt>
          <dd className="mt-1 break-words text-sm font-medium text-[#292521]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function titleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function fieldValue(value: unknown) {
  if (value === undefined || value === null) {
    return "none";
  }

  return String(value);
}

type CallIncidentDetailProps = {
  callId: string;
};

export function CallIncidentDetail({ callId }: CallIncidentDetailProps) {
  const incidentBundle = useQuery(api.opsData.getIncidentBundleByCallId, {
    callId,
  });

  const useLocalDemoFallback =
    incidentBundle !== undefined &&
    !incidentBundle.call &&
    callId === "demo-roof-leak";
  const localDemoRetest = mockDemoTestRuns[0];
  const localDemoBundle = useLocalDemoFallback
    ? {
        call: mockDemoCall,
        organization: getOrganization(mockDemoCall.organizationId),
        location: getLocation(mockDemoCall.locationId),
        agent: getAgent(mockDemoCall.agentId),
        crmSyncAttempt: mockDemoCrmSyncAttempt,
        ticket: mockDemoTicket,
        configChanges: mockDemoConfigChanges,
        retestRun: localDemoRetest,
        testScenario: testScenarios.find(
          (scenario) => scenario.id === localDemoRetest?.scenarioId,
        ),
        missingRecords: [],
      }
    : undefined;
  const resolvedBundle = localDemoBundle ?? incidentBundle;

  const isLoading = resolvedBundle === undefined;
  const demoCall = resolvedBundle?.call;
  const organization = resolvedBundle?.organization;
  const location = resolvedBundle?.location;
  const agent = resolvedBundle?.agent;
  const demoCrmSyncAttempt = resolvedBundle?.crmSyncAttempt;
  const demoTicket = resolvedBundle?.ticket;
  const demoConfigChanges = resolvedBundle?.configChanges ?? [];
  const retestRun = resolvedBundle?.retestRun;
  const retestScenario = resolvedBundle?.testScenario;
  const missingRecords = resolvedBundle?.missingRecords ?? [];

  if (isLoading) {
    return (
      <>
        <PageHeader
          title="Incident Report"
          description="Loading the call and related Convex records."
          eyebrow="Review Queue"
          action={<StatusBadge tone="neutral">Loading</StatusBadge>}
        />

        <div className="mb-5">
          <Link
            href="/calls"
            className="text-sm font-semibold text-[#a64b2a] underline decoration-[#c99072] underline-offset-4 hover:text-[#7e351f]"
          >
            Back to Review Queue
          </Link>
        </div>

        <SectionPanel title="Loading investigation">
          <div className="rounded-lg border border-[#d8ccbd] bg-[#f8f2e9] px-4 py-8 text-center text-sm text-[#6f665d]">
            Loading call records from Convex...
          </div>
        </SectionPanel>
      </>
    );
  }

  if (
    !demoCall ||
    !organization ||
    !location ||
    !agent ||
    missingRecords.length > 0
  ) {
    return (
      <>
        <PageHeader
          title="Incident Report"
          description="The investigation could not render because one or more linked Convex records are missing."
          eyebrow="Review Queue"
          action={<StatusBadge tone="danger">Missing records</StatusBadge>}
        />

        <div className="mb-5">
          <Link
            href="/calls"
            className="text-sm font-semibold text-[#a64b2a] underline decoration-[#c99072] underline-offset-4 hover:text-[#7e351f]"
          >
            Back to Review Queue
          </Link>
        </div>

        <SectionPanel title="Missing Convex records">
          <div className="rounded-lg border border-dashed border-[#c4b6a6] bg-[#f8f2e9] px-4 py-8">
            <p className="text-sm font-medium text-[#3f3934]">
              Seed or repair these records before reviewing this incident:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#6f665d]">
              {missingRecords.map((record) => (
                <li key={record}>{record}</li>
              ))}
            </ul>
          </div>
        </SectionPanel>
      </>
    );
  }

  const hasCompletedFixEvidence =
    demoConfigChanges.length > 0 && Boolean(retestRun && retestScenario);

  return (
    <>
      <PageHeader
        title="Incident Report"
        description={
          hasCompletedFixEvidence
            ? "Fixed and retested incident: call trace, CRM sync, ticket, config fix, and retest evidence."
            : demoTicket
              ? "Fresh incident: detected and ticketed; fix and retest evidence are pending."
              : "Fresh incident: detected; linked operational records are pending."
        }
        eyebrow="Review Queue"
        action={
          <StatusBadge tone={demoCrmSyncAttempt?.status === "failed" ? "danger" : "neutral"}>
            {demoCrmSyncAttempt
              ? titleCase(demoCrmSyncAttempt.status)
              : "No CRM attempt"}
          </StatusBadge>
        }
      />

      <div className="mb-5">
        <Link
          href="/calls"
          className="text-sm font-semibold text-[#a64b2a] underline decoration-[#c99072] underline-offset-4 hover:text-[#7e351f]"
        >
          Back to Review Queue
        </Link>
      </div>

      <div className="grid min-w-0 gap-5">
        <SectionPanel title="Incident Report" eyebrow={`${organization.name} / ${location.name}`}>
          <div className="mb-5 flex min-w-0 flex-wrap items-center gap-2 border-b border-[#e6ddd1] pb-4">
            <StatusBadge tone={demoCall.riskScore >= 80 ? "danger" : "warning"}>
              Risk Score {demoCall.riskScore}
            </StatusBadge>
            <StatusBadge tone={demoCrmSyncAttempt?.status === "failed" ? "danger" : "info"}>
              CRM {demoCrmSyncAttempt ? titleCase(demoCrmSyncAttempt.status) : "delivery pending"}
            </StatusBadge>
            <code className="mono-value inline-block max-w-full rounded border border-[#d8ccbd] bg-[#ede4d6] px-2 py-1 text-[#554d46]">
              {demoCall.id}
            </code>
          </div>
          <DetailGrid
            items={[
              { label: "Client", value: organization.name },
              { label: "Location", value: location.name },
              {
                label: "Agent",
                value: `${agent.name} ${demoCall.agentVersion}`,
              },
              {
                label: "Call Outcome",
                value: titleCase(demoCall.outcome),
              },
              {
                label: "CRM Delivery Status",
                value: demoCrmSyncAttempt ? titleCase(demoCrmSyncAttempt.status) : "Pending linked attempt",
              },
              {
                label: "Error Code",
                value: <code className="mono-value">{demoCrmSyncAttempt?.errorCode ?? "none"}</code>,
              },
              {
                label: "Prompt Version",
                value: <code className="mono-value">{demoCall.promptVersion}</code>,
              },
              {
                label: "Retest Status",
                value: retestRun ? (
                  <StatusBadge tone={retestRun.result === "passed" ? "success" : "warning"}>
                    Retest {titleCase(retestRun.result)}
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="info">Pending</StatusBadge>
                ),
              },
              {
                label: "Config Change",
                value: demoConfigChanges.length > 0 ? "Recorded" : <StatusBadge tone="info">Pending</StatusBadge>,
              },
            ]}
          />
          <div className="mt-5 grid gap-px overflow-hidden rounded-md border border-[#d8ccbd] bg-[#d8ccbd] lg:grid-cols-2">
            <div className="bg-[#f8f2e9] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a6f65]">Root Cause</h3>
              <p className="mt-2 text-sm leading-6 text-[#3f3934]">
                {demoCall.id === "demo-roof-leak" ? (
                  <>The caller information was captured, but the booking did not sync because the Denver location was missing the <code className="mono-value">roof_leak</code> → <code className="mono-value">job_type_id</code> mapping.</>
                ) : demoTicket?.rootCause ?? "Root cause pending linked ticket review."}
              </p>
            </div>
            <div className="bg-[#fffcf7] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a6f65]">Recommended Fix</h3>
              <p className="mt-2 text-sm leading-6 text-[#3f3934]">
                {demoTicket?.recommendedFix ?? "Review the call and provider response, then record the smallest safe configuration change."}
              </p>
            </div>
            <div className="bg-[#fffcf7] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a6f65]">Client Reply Draft</h3>
              <p className="mt-2 text-sm leading-6 text-[#3f3934]">
                {demoTicket?.clientSafeExplanation ?? "We captured the call and are reviewing the expected business record before confirming next steps."}
              </p>
            </div>
            <div className="bg-[#f8f2e9] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a6f65]">Retest Status</h3>
              <p className="mt-2 text-sm leading-6 text-[#3f3934]">
                {retestRun?.notes ?? "Pending. Run the matching scenario after the configuration change is recorded."}
              </p>
            </div>
          </div>

          <aside className="mt-5 rounded-md border border-[#c8d3d8] bg-[#e4ebee] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#526775]">Why this matters</p>
            <p className="mt-2 max-w-[72ch] text-sm font-medium leading-6 text-[#33454f]">
              The agent was not the only possible failure point. The conversation sounded handled, but the business record failed downstream.
            </p>
          </aside>
        </SectionPanel>

        <SectionPanel title="Transcript" eyebrow="Conversation evidence">
          <div className="space-y-3">
            {demoCall.transcript.map((line: TranscriptTurn, index: number) => (
              <div key={index} className="rounded-md border border-[#e0d5c8] bg-[#f8f2e9] p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a6f65]">
                  {line.speaker}
                </p>
                <p className="mt-1 text-sm leading-6 text-[#3f3934]">{line.text}</p>
              </div>
            ))}
          </div>
        </SectionPanel>

        <SectionPanel title="Call Summary" eyebrow="Post-call analysis">
          <p className="text-sm leading-6 text-[#554d46]">{demoCall.aiSummary}</p>
        </SectionPanel>

        <SectionPanel title="Captured Fields" eyebrow="Structured call data">
          <DataTable
            columns={["Field", "Value"]}
            rows={Object.entries(demoCall.extractedFields).map(([field, value]) => [
              field,
              fieldValue(value),
            ])}
          />
        </SectionPanel>

        {demoCrmSyncAttempt ? (
          <div className="grid gap-5 xl:grid-cols-2">
            <SectionPanel title="CRM payload" eyebrow="Attempted booking">
              <JsonBlock value={demoCrmSyncAttempt.payload} />
            </SectionPanel>

            <SectionPanel title="CRM Delivery Response" eyebrow={demoCrmSyncAttempt.provider}>
              <DetailGrid
                items={[
                  {
                    label: "Status",
                    value: (
                      <StatusBadge tone={demoCrmSyncAttempt.status === "failed" ? "danger" : "neutral"}>
                        {demoCrmSyncAttempt.status}
                      </StatusBadge>
                    ),
                  },
                  { label: "Error code", value: <code className="mono-value">{demoCrmSyncAttempt.errorCode ?? "none"}</code> },
                  { label: "Retryable", value: demoCrmSyncAttempt.retryable ? "Yes" : "No" },
                  {
                    label: "External CRM ID",
                    value: <code className="mono-value">{demoCrmSyncAttempt.externalCrmId ?? "none"}</code>,
                  },
                ]}
              />
              <p className="mt-4 text-sm leading-6 text-[#554d46]">
                {fieldValue(demoCrmSyncAttempt.response.message)}
              </p>
            </SectionPanel>
          </div>
        ) : null}

        {demoTicket ? (
          <>
            <SectionPanel title="Ticket" eyebrow={demoTicket.id}>
              <DetailGrid
                items={[
                  { label: "Title", value: demoTicket.title },
                  {
                    label: "Status",
                    value: <StatusBadge tone="warning">{titleCase(demoTicket.status)}</StatusBadge>,
                  },
                  {
                    label: "Severity",
                    value: <StatusBadge tone="danger">{titleCase(demoTicket.severity)}</StatusBadge>,
                  },
                  { label: "Owner", value: demoTicket.owner },
                ]}
              />
            </SectionPanel>

            <div className="grid gap-5 xl:grid-cols-2">
              <SectionPanel title="Root Cause" eyebrow="Ops diagnosis">
                <p className="text-sm leading-6 text-[#554d46]">{demoTicket.rootCause}</p>
              </SectionPanel>

              <SectionPanel title="Recommended Fix" eyebrow="Config change">
                <p className="text-sm leading-6 text-[#554d46]">
                  {demoTicket.recommendedFix}
                </p>
              </SectionPanel>
            </div>

            <SectionPanel title="Client Reply Draft" eyebrow="Support-ready wording">
              <p className="text-sm leading-6 text-[#554d46]">
                {demoTicket.clientSafeExplanation}
              </p>
            </SectionPanel>
          </>
        ) : null}

        <SectionPanel title="Config Change and Retest Evidence" eyebrow="Proof after fix">
          <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            {demoConfigChanges.length > 0 ? (
              <DataTable
                columns={["Time", "Change", "Detail"]}
                rows={demoConfigChanges.map((item: ConfigChange) => [
                  item.time,
                  titleCase(item.changeType),
                  item.description,
                ])}
              />
            ) : (
              <div className="rounded-lg border border-dashed border-[#c4b6a6] bg-[#f8f2e9] p-4">
                <p className="text-sm font-semibold text-[#292521]">
                  Config change pending.
                </p>
                <p className="mt-2 text-sm leading-6 text-[#6f665d]">
                  Next step: apply the recommended fix, then record a config change.
                </p>
              </div>
            )}
            {retestRun ? (
              <div className="rounded-lg border border-[#b9d0c0] bg-[#e7f0e9] p-4">
                <div className="mb-3">
                  <StatusBadge tone={retestRun.result === "passed" ? "success" : "warning"}>
                    Retest {titleCase(retestRun.result)}
                  </StatusBadge>
                </div>
                <DetailGrid
                  items={[
                    {
                      label: "Scenario",
                      value: retestScenario?.name ?? "No linked regression scenario yet.",
                    },
                    { label: "Prompt", value: retestRun.promptVersion },
                    { label: "Config", value: retestRun.configVersion },
                    {
                      label: "CRM result",
                      value: retestRun.correctCrmPayload ? "booking_created" : "blocked",
                    },
                    {
                      label: "Required fields",
                      value: retestRun.requiredFieldsCollected ? "Collected" : "Missing",
                    },
                  ]}
                />
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#c4b6a6] bg-[#f8f2e9] p-4">
                <p className="text-sm font-semibold text-[#292521]">Retest pending.</p>
                <p className="mt-2 text-sm leading-6 text-[#6f665d]">
                  No linked regression scenario yet.
                </p>
                <p className="mt-2 text-sm leading-6 text-[#6f665d]">
                  Next step: run the matching regression scenario after the fix.
                </p>
              </div>
            )}
          </div>
        </SectionPanel>
      </div>
    </>
  );
}
