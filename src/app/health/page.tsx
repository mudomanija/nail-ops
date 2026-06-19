import Link from "next/link";
import { DataTable, MetricCard, PageHeader, SectionPanel, StatusBadge } from "@/components/ui";
import { calls, crmSyncAttempts, getOrganization, locations, tickets } from "@/lib/mock-data";

const callsNeedingReview = calls.filter((call) => call.needsReview);
const failedCrmSyncs = crmSyncAttempts.filter((attempt) => attempt.status === "failed");
const highRiskTickets = tickets.filter(
  (ticket) => ticket.severity === "high" || ticket.severity === "critical",
);
const locationsWithConfigRisk = locations.filter(
  (location) => location.mappingStatus !== "ready" || location.goLiveStatus !== "live",
);

export default function HealthPage() {
  return (
    <>
      <PageHeader
        title="Today’s Ops Risks"
        description="The calls and configuration failures most likely to require an operator decision today."
        eyebrow="Operations desk"
        action={<StatusBadge tone="warning">{callsNeedingReview.length} calls need review</StatusBadge>}
      />

      <section className="mb-6 overflow-hidden rounded-lg border border-[#c99072] bg-[#fffcf7]" aria-labelledby="pinned-incident">
        <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatusBadge tone="danger">Pinned Incident</StatusBadge>
              <span className="mono-value text-[#6f665d]">TCK-1042</span>
            </div>
            <h2 id="pinned-incident" className="text-xl font-semibold tracking-tight text-[#292521]">
              Front Range Roofing / Denver
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#554d46]">Urgent roof leak</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="rounded border border-[#dfb3ac] bg-[#f5e3df] px-2 py-1 text-xs font-semibold text-[#87362f]">
                INVALID_JOB_TYPE
              </code>
              <span className="text-sm text-[#6f665d]">CRM rejected expected booking</span>
            </div>
            <p className="mt-4 max-w-[68ch] text-sm leading-6 text-[#554d46]">
              A call can sound handled while the business record fails downstream.
            </p>
          </div>
          <Link
            href="/calls/demo-roof-leak"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-[#a64b2a] px-4 text-sm font-semibold text-[#fffcf7] hover:bg-[#7e351f]"
          >
            Open Incident Report
          </Link>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Calls reviewed" value={String(calls.length)} detail="Synthetic day" />
        <MetricCard label="Calls needing review" value={String(callsNeedingReview.length)} detail="Operator queue" tone="warning" />
        <MetricCard label="CRM delivery failures" value={String(failedCrmSyncs.length)} detail="Record failed" tone="danger" />
        <MetricCard label="High-risk incidents" value={String(highRiskTickets.length)} detail="High or critical" tone="danger" />
        <MetricCard label="Locations with config risk" value={String(locationsWithConfigRisk.length)} detail="Mapping or go-live" tone="warning" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <SectionPanel title="Risk by location" eyebrow="Where to look next">
          <DataTable
            columns={["Location", "Client", "Mapping status", "Last test", "Go-live"]}
            rows={locationsWithConfigRisk.slice(0, 6).map((location) => [
              location.name,
              getOrganization(location.organizationId)?.name ?? "Unknown client",
              location.mappingStatus.replaceAll("_", " "),
              location.lastTestResult.replaceAll("_", " "),
              location.goLiveStatus,
            ])}
          />
        </SectionPanel>

        <SectionPanel title="Production boundary" eyebrow="Evidence policy">
          <p className="max-w-[62ch] text-sm leading-6 text-[#554d46]">
            Webhook accepts signed Retell events only. Demo records are synthetic unless documented.
          </p>
          <dl className="mt-5 divide-y divide-[#e6ddd1] border-y border-[#e6ddd1] text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#6f665d]">Live input</dt>
              <dd className="font-semibold text-[#292521]">Signed Retell webhook</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#6f665d]">Demo volume</dt>
              <dd className="font-semibold text-[#292521]">Clearly synthetic</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#6f665d]">Operator standard</dt>
              <dd className="font-semibold text-[#292521]">Verify before client reply</dd>
            </div>
          </dl>
        </SectionPanel>
      </div>
    </>
  );
}
