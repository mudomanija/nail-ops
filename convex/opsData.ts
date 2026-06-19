import {
  internalMutationGeneric as internalMutation,
  queryGeneric as query,
} from "convex/server";
import { v } from "convex/values";

import type { ProcessSimulatedCallInput } from "../src/lib/process-simulated-call";
import type { CallRiskFinding } from "../src/lib/qa-classifier";
import type { Call, TranscriptTurn } from "../src/lib/types";

type ProcessedCallResult = {
  crmResult: {
    provider: "ServiceTitanSim" | "JobberSim" | "HousecallProSim";
    status: "synced" | "failed";
    expectedAction: "create_booking";
    externalCrmId?: string;
    errorCode?: string;
    retryable: boolean;
    rootCause?: string;
    rawResponse: Record<string, unknown>;
  };
  classifierFinding: CallRiskFinding;
  ticketDraft:
    | {
        title: string;
        status: "needs_review";
        severity: Exclude<CallRiskFinding["severity"], "none">;
        rootCause: string;
        recommendedFix: string;
        clientSafeExplanation: string;
      }
    | undefined;
};

function normalizeTranscript(
  transcript: ProcessSimulatedCallInput["transcript"],
): TranscriptTurn[] {
  if (Array.isArray(transcript)) {
    return transcript;
  }

  if (typeof transcript === "string" && transcript.trim().length > 0) {
    return [{ speaker: "Caller", text: transcript }];
  }

  return [{ speaker: "Caller", text: "No transcript was supplied." }];
}

function callIssueType(
  finding: CallRiskFinding,
): Call["issueType"] {
  switch (finding.issueType) {
    case "none":
      return "none";
    case "silent_crm_failure":
      return "crm_sync_failed";
    case "crm_mapping_error":
      return "missing_mapping";
    case "escalation_missed":
      return "caller_asked_for_human";
    case "incomplete_high_value_lead":
      return "incomplete_address";
  }
}

function riskScore(finding: CallRiskFinding) {
  switch (finding.severity) {
    case "critical":
      return 95;
    case "high":
      return 80;
    case "medium":
      return 55;
    case "none":
      return 10;
  }
}

function revenueRisk(severity: Exclude<CallRiskFinding["severity"], "none">) {
  switch (severity) {
    case "critical":
    case "high":
      return "high";
    case "medium":
      return "medium";
  }
}

export const listOrganizations = query({
  handler: async (ctx) => ctx.db.query("organizations").collect(),
});

export const listLocations = query({
  handler: async (ctx) => ctx.db.query("locations").collect(),
});

export const listAgents = query({
  handler: async (ctx) => ctx.db.query("agents").collect(),
});

export const listCalls = query({
  handler: async (ctx) => ctx.db.query("calls").collect(),
});

export const listCrmSyncAttempts = query({
  handler: async (ctx) => ctx.db.query("crmSyncAttempts").collect(),
});

export const listTickets = query({
  handler: async (ctx) => ctx.db.query("tickets").collect(),
});

export const listConfigChanges = query({
  handler: async (ctx) => ctx.db.query("configChanges").collect(),
});

export const listTestScenarios = query({
  handler: async (ctx) => ctx.db.query("testScenarios").collect(),
});

export const listTestRuns = query({
  handler: async (ctx) => ctx.db.query("testRuns").collect(),
});

export const getIncidentBundleByCallId = query({
  args: {
    callId: v.string(),
  },
  handler: async (ctx, args) => {
    const call = await ctx.db
      .query("calls")
      .withIndex("by_external_id", (queryBuilder) =>
        queryBuilder.eq("id", args.callId),
      )
      .first();

    const organization = call
      ? await ctx.db
          .query("organizations")
          .withIndex("by_external_id", (queryBuilder) =>
            queryBuilder.eq("id", call.organizationId),
          )
          .first()
      : null;

    const location = call
      ? await ctx.db
          .query("locations")
          .withIndex("by_external_id", (queryBuilder) =>
            queryBuilder.eq("id", call.locationId),
          )
          .first()
      : null;

    const agent = call
      ? await ctx.db
          .query("agents")
          .withIndex("by_external_id", (queryBuilder) =>
            queryBuilder.eq("id", call.agentId),
          )
          .first()
      : null;

    const crmSyncAttempt = call
      ? await ctx.db
          .query("crmSyncAttempts")
          .filter((queryBuilder) =>
            queryBuilder.eq(queryBuilder.field("callId"), args.callId),
          )
          .first()
      : null;

    const ticket = call
      ? await ctx.db
          .query("tickets")
          .filter((queryBuilder) =>
            queryBuilder.eq(queryBuilder.field("callId"), args.callId),
          )
          .first()
      : null;

    const configChanges = ticket
      ? await ctx.db
          .query("configChanges")
          .filter((queryBuilder) =>
            queryBuilder.eq(queryBuilder.field("ticketId"), ticket.id),
          )
          .collect()
      : [];

    const retestRun = call
      ? await ctx.db
          .query("testRuns")
          .filter((queryBuilder) =>
            queryBuilder.eq(queryBuilder.field("relatedCallId"), args.callId),
          )
          .first()
      : null;

    const testScenario = retestRun
      ? await ctx.db
          .query("testScenarios")
          .withIndex("by_external_id", (queryBuilder) =>
            queryBuilder.eq("id", retestRun.scenarioId),
          )
          .first()
      : null;

    const missingRecords = [
      !call ? `call ${args.callId}` : undefined,
      call && !organization ? "organization" : undefined,
      call && !location ? "location" : undefined,
      call && !agent ? "agent" : undefined,
    ].filter((record): record is string => record !== undefined);

    return {
      call,
      organization,
      location,
      agent,
      crmSyncAttempt,
      ticket,
      configChanges,
      retestRun,
      testScenario,
      missingRecords,
    };
  },
});

export const ingestProcessedCall = internalMutation({
  args: {
    normalizedInput: v.any(),
    processedCall: v.any(),
    rawPayload: v.any(),
    ingestedAt: v.string(),
  },
  handler: async (ctx, args) => {
    const input = args.normalizedInput as ProcessSimulatedCallInput;
    const processed = args.processedCall as ProcessedCallResult;
    const callId = input.callId;
    const existingCall = await ctx.db
      .query("calls")
      .withIndex("by_external_id", (queryBuilder) =>
        queryBuilder.eq("id", callId),
      )
      .first();

    if (existingCall) {
      return {
        status: "already_ingested",
        callId,
        existingRecord: true,
      };
    }

    const crmSyncAttemptId = `${callId}-crm-sync-${args.ingestedAt}`;
    const ticketId = processed.ticketDraft
      ? `${callId}-ticket-${args.ingestedAt}`
      : undefined;

    await ctx.db.insert("calls", {
      id: callId,
      sourceEvent: "retell.call_analyzed",
      rawPayload: args.rawPayload,
      route: "/retell/webhook",
      time: args.ingestedAt,
      organizationId: input.organizationId,
      locationId: input.locationId,
      agentId: input.agentId,
      agentVersion: input.agentVersion,
      promptVersion: input.promptVersion,
      customerName: input.callerName ?? "Unknown caller",
      outcome: input.bookingStatus,
      sentiment: input.callerAskedForHuman ? "negative" : "neutral",
      riskScore: riskScore(processed.classifierFinding),
      issueType: callIssueType(processed.classifierFinding),
      needsReview: processed.classifierFinding.needsReview,
      transcript: normalizeTranscript(input.transcript),
      aiSummary: input.summary ?? "No call summary was supplied.",
      extractedFields: {
        callerName: input.callerName,
        callerPhone: input.callerPhone,
        serviceAddress: input.serviceAddress,
        jobType: input.jobType,
        urgency: input.urgency,
        requestedAction: processed.crmResult.expectedAction,
        bookingStatus: input.bookingStatus,
      },
    });

    await ctx.db.insert("crmSyncAttempts", {
      id: crmSyncAttemptId,
      callId,
      expectedAction: processed.crmResult.expectedAction,
      provider: processed.crmResult.provider,
      status: processed.crmResult.status,
      externalCrmId: processed.crmResult.externalCrmId,
      errorCode: processed.crmResult.errorCode,
      retryable: processed.crmResult.retryable,
      rootCause:
        processed.crmResult.rootCause ??
        processed.classifierFinding.rootCause,
      payload: {
        callId,
        organizationId: input.organizationId,
        locationId: input.locationId,
        callerName: input.callerName,
        callerPhone: input.callerPhone,
        serviceAddress: input.serviceAddress,
        jobType: input.jobType,
        jobTypeId: input.jobTypeId,
        urgency: input.urgency,
        scheduledWindow: input.scheduledWindow,
        businessUnitId: input.businessUnitId,
        campaignId: input.campaignId,
      },
      response: processed.crmResult.rawResponse,
    });

    if (processed.ticketDraft && ticketId) {
      await ctx.db.insert("tickets", {
        id: ticketId,
        callId,
        title: processed.ticketDraft.title,
        status: processed.ticketDraft.status,
        severity: processed.ticketDraft.severity,
        owner: "Ops QA",
        rootCause: processed.ticketDraft.rootCause,
        recommendedFix: processed.ticketDraft.recommendedFix,
        clientSafeExplanation: processed.ticketDraft.clientSafeExplanation,
        revenueRisk: revenueRisk(processed.ticketDraft.severity),
      });
    }

    return {
      status: "ingested",
      callId,
      crmSyncAttemptId,
      ticketId,
      classifierFinding: processed.classifierFinding,
    };
  },
});
