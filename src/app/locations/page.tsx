import {
  PageHeader,
  RecordFields,
  RecordItem,
  RecordList,
  SectionPanel,
  StatusBadge,
} from "@/components/ui";
import { getAgent, getOrganization, locations } from "@/lib/mock-data";
import type { Location } from "@/lib/types";

function titleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function mappingBadge(location: Location) {
  if (location.mappingStatus === "ready") {
    return <StatusBadge tone="success">Ready</StatusBadge>;
  }

  if (location.mappingStatus === "partial") {
    return <StatusBadge tone="warning">Partial</StatusBadge>;
  }

  return <StatusBadge tone="danger">Missing mapping</StatusBadge>;
}

function testBadge(location: Location) {
  if (location.lastTestResult === "passed") return <StatusBadge tone="success">Test passed</StatusBadge>;
  if (location.lastTestResult === "failed") return <StatusBadge tone="danger">Test failed</StatusBadge>;
  return <StatusBadge tone="warning">Test needs review</StatusBadge>;
}

function goLiveBadge(location: Location) {
  if (location.goLiveStatus === "live") return <StatusBadge tone="success">Live</StatusBadge>;
  if (location.goLiveStatus === "blocked") return <StatusBadge tone="danger">Go-live blocked</StatusBadge>;
  return <StatusBadge tone="warning">Watching</StatusBadge>;
}

export default function LocationsPage() {
  return (
    <>
      <PageHeader
        title="Location Setup Matrix"
        description="Most production failures are config, routing, mapping, or integration failures before they are model failures."
        eyebrow="Franchise and multi-location readiness"
        action={<StatusBadge tone="warning">Mapping gaps</StatusBadge>}
      />

      <SectionPanel title="Location readiness" eyebrow="Routing, agent, CRM, and go-live checks">
        <RecordList>
          {locations.map((location) => {
            const organization = getOrganization(location.organizationId);
            const agent = getAgent(location.agentId);

            return (
              <RecordItem
                key={location.id}
                title={`${organization?.name ?? "Unknown client"} / ${location.name}`}
                subtitle={`${location.phoneNumber} · ${location.bookingEnabled ? "Booking enabled" : "After-hours booking off"}`}
                status={<>{mappingBadge(location)}{testBadge(location)}{goLiveBadge(location)}</>}
              >
                <RecordFields
                  items={[
                    { label: "Agent", value: agent?.name ?? "Unknown", emphasis: true },
                    { label: "Prompt version", value: location.promptVersion, mono: true },
                    { label: "CRM provider", value: location.crmProvider },
                    { label: "Mapping status", value: titleCase(location.mappingStatus), emphasis: location.mappingStatus !== "ready" },
                    { label: "Last test result", value: titleCase(location.lastTestResult) },
                    { label: "Go-live status", value: titleCase(location.goLiveStatus), emphasis: location.goLiveStatus !== "live" },
                    { label: "CRM location ID", value: location.crmLocationId, mono: true },
                    { label: "Transfer number", value: location.transferNumber, mono: true },
                  ]}
                />
              </RecordItem>
            );
          })}
        </RecordList>
      </SectionPanel>
    </>
  );
}
