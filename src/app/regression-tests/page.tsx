import {
  PageHeader,
  RecordFields,
  RecordItem,
  RecordList,
  SectionPanel,
  StatusBadge,
} from "@/components/ui";
import { getLocation, getOrganization, testRuns, testScenarios } from "@/lib/mock-data";
import type { TestRun } from "@/lib/types";

function resultBadge(run?: TestRun) {
  if (!run) return <StatusBadge tone="info">Not run</StatusBadge>;
  if (run.result === "passed") return <StatusBadge tone="success">Pass</StatusBadge>;
  if (run.result === "needs_review") return <StatusBadge tone="warning">Needs review</StatusBadge>;
  return <StatusBadge tone="danger">Fail</StatusBadge>;
}

const requiredScenarioNames = [
  "urgent roof leak",
  "pricing question",
  "caller asks for human",
  "out of service area",
  "incomplete address",
  "angry caller",
];

export default function RegressionTestsPage() {
  const scenarios = requiredScenarioNames.map((name) => {
    const scenario = testScenarios.find((item) => item.name === name);
    const run = scenario ? testRuns.find((item) => item.scenarioId === scenario.id) : undefined;
    const location = run ? getLocation(run.locationId) : undefined;
    const organization = location ? getOrganization(location.organizationId) : undefined;

    return {
      name,
      run,
      version: run ? `${run.promptVersion} / ${run.configVersion}` : "Pending scenario setup",
      requiredFields: scenario?.requiredFields.join(", ") ?? "callerName, callerPhone, urgency, requestedAction",
      crmExpectation: run ? (run.correctCrmPayload ? "Expected payload valid" : "Payload invalid or blocked") : "No business record until escalation path is defined",
      nextAction: run?.result === "passed"
        ? "Keep in release gate"
        : run
          ? run.notes
          : "Add scenario, define expected escalation, then run",
      location: organization && location ? `${organization.name} / ${location.name}` : "All applicable locations",
    };
  });

  return (
    <>
      <PageHeader
        title="Retest Lab"
        description="Every prompt or configuration change needs a named scenario, expected CRM behavior, and recorded validation."
        eyebrow="Change validation"
        action={<StatusBadge tone="warning">Unvalidated changes stay pending</StatusBadge>}
      />

      <SectionPanel title="Required scenarios" eyebrow="Release gate">
        <RecordList>
          {scenarios.map((scenario) => (
            <RecordItem
              key={scenario.name}
              title={scenario.name}
              subtitle={scenario.location}
              status={resultBadge(scenario.run)}
            >
              <RecordFields
                items={[
                  { label: "Prompt / config version", value: scenario.version, mono: true },
                  { label: "Required fields", value: scenario.requiredFields, mono: true },
                  { label: "CRM payload expectation", value: scenario.crmExpectation, emphasis: scenario.run?.correctCrmPayload === false },
                  { label: "Next action", value: scenario.nextAction, wide: true, emphasis: scenario.run?.result !== "passed" },
                ]}
              />
            </RecordItem>
          ))}
        </RecordList>
      </SectionPanel>
    </>
  );
}
