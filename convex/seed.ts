import {
  agents,
  calls,
  configChanges,
  crmSyncAttempts,
  locations,
  organizations,
  testRuns,
  testScenarios,
  tickets,
} from "../src/lib/mock-data";
import {
  mutationGeneric as mutation,
  type GenericDataModel,
  type GenericDocument,
  type GenericMutationCtx,
} from "convex/server";
import type { GenericId } from "convex/values";

type SeedTableName =
  | "organizations"
  | "locations"
  | "agents"
  | "calls"
  | "crmSyncAttempts"
  | "tickets"
  | "configChanges"
  | "testScenarios"
  | "testRuns";

type SeedRecord = { id: string };

function assertSeedAllowed() {
  if (process.env.ALLOW_SEED_MUTATION !== "true") {
    throw new Error(
      "Seed mutation is disabled. Set ALLOW_SEED_MUTATION=true only while seeding trusted demo data.",
    );
  }
}

async function upsertRecords(
  ctx: GenericMutationCtx<GenericDataModel>,
  tableName: SeedTableName,
  records: readonly SeedRecord[],
) {
  for (const record of records) {
    const existing = await ctx.db
      .query(tableName)
      .withIndex("by_external_id", (queryBuilder) =>
        queryBuilder.eq("id", record.id),
      )
      .unique();

    if (existing) {
      await ctx.db.replace(
        existing._id as GenericId<SeedTableName>,
        record as GenericDocument,
      );
    } else {
      await ctx.db.insert(tableName, record as GenericDocument);
    }
  }

  return records.length;
}

export const seedExistingMockData = mutation({
  handler: async (ctx) => {
    assertSeedAllowed();

    return {
      organizations: await upsertRecords(ctx, "organizations", organizations),
      locations: await upsertRecords(ctx, "locations", locations),
      agents: await upsertRecords(ctx, "agents", agents),
      calls: await upsertRecords(ctx, "calls", calls),
      crmSyncAttempts: await upsertRecords(
        ctx,
        "crmSyncAttempts",
        crmSyncAttempts,
      ),
      tickets: await upsertRecords(ctx, "tickets", tickets),
      configChanges: await upsertRecords(
        ctx,
        "configChanges",
        configChanges,
      ),
      testScenarios: await upsertRecords(
        ctx,
        "testScenarios",
        testScenarios,
      ),
      testRuns: await upsertRecords(ctx, "testRuns", testRuns),
    };
  },
});
