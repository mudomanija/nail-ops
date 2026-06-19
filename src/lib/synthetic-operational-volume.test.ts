import { describe, expect, it } from "vitest";

import { demoCall, demoCrmSyncAttempt } from "./mock-data";
import { syntheticIssueDistribution, syntheticOperationalVolume } from "./synthetic-operational-volume";

describe("synthetic operational volume", () => {
  it("creates the requested deterministic queue volume and relationships", () => {
    const volume = syntheticOperationalVolume;
    const riskyCalls = volume.calls.filter((call) => call.needsReview);
    const cleanCalls = volume.calls.filter((call) => !call.needsReview);
    const organizationIds = new Set([
      "org-front-range-roofing",
      "org-superior-fencing",
      ...volume.organizations.map((organization) => organization.id),
    ]);
    const locationIds = new Set([
      "loc-front-range-denver",
      ...volume.locations.map((location) => location.id),
    ]);
    const agentIds = new Set(["agent-ava", "agent-nora", "agent-mia"]);

    expect(volume.calls).toHaveLength(80);
    expect(cleanCalls).toHaveLength(55);
    expect(riskyCalls).toHaveLength(25);
    expect(volume.crmSyncAttempts).toHaveLength(80);
    expect(volume.tickets).toHaveLength(25);
    expect(new Set(volume.calls.map((call) => call.id)).size).toBe(80);
    expect(volume.calls.every((call) => organizationIds.has(call.organizationId))).toBe(true);
    expect(volume.calls.every((call) => locationIds.has(call.locationId))).toBe(true);
    expect(volume.calls.every((call) => agentIds.has(call.agentId))).toBe(true);
    expect(volume.crmSyncAttempts.every((attempt) => volume.calls.some((call) => call.id === attempt.callId))).toBe(true);
    expect(volume.tickets.every((ticket) => riskyCalls.some((call) => call.id === ticket.callId))).toBe(true);
    expect(Object.values(syntheticIssueDistribution).reduce((sum, count) => sum + count, 0)).toBe(25);
  });

  it("only attaches config changes and retests to resolved synthetic incidents", () => {
    const volume = syntheticOperationalVolume;
    const ticketsById = new Map(volume.tickets.map((ticket) => [ticket.id, ticket]));
    const ticketsByCallId = new Map(volume.tickets.map((ticket) => [ticket.callId, ticket]));

    expect(volume.configChanges).toHaveLength(4);
    expect(volume.testRuns).toHaveLength(4);
    expect(volume.configChanges.every((change) => ticketsById.get(change.ticketId)?.status === "fixed")).toBe(true);
    expect(volume.testRuns.every((run) => run.relatedCallId && ticketsByCallId.get(run.relatedCallId)?.status === "fixed")).toBe(true);
    expect(volume.tickets.filter((ticket) => ticket.status === "fixed")).toHaveLength(4);
  });

  it("uses visibly synthetic customer data and keeps the pinned incident outside the generated set", () => {
    const volume = syntheticOperationalVolume;

    expect(volume.calls.some((call) => call.id === "demo-roof-leak")).toBe(false);
    expect(volume.calls.every((call) => call.customerName.startsWith("Synthetic Caller"))).toBe(true);
    expect(volume.calls.every((call) => call.extractedFields.callerPhone?.includes("555-"))).toBe(true);
    expect(volume.calls.every((call) => call.extractedFields.serviceAddress?.includes("Synthetic") || call.extractedFields.serviceAddress?.includes("Test Lane"))).toBe(true);
    expect(volume.crmSyncAttempts.every((attempt) => attempt.externalCrmId === undefined || attempt.externalCrmId.startsWith("SYN-CRM-"))).toBe(true);
    expect(demoCall).toMatchObject({
      id: "demo-roof-leak",
      organizationId: "org-front-range-roofing",
      locationId: "loc-front-range-denver",
      issueType: "missing_mapping",
    });
    expect(demoCrmSyncAttempt).toMatchObject({
      provider: "ServiceTitanSim",
      errorCode: "INVALID_JOB_TYPE",
    });
  });
});
