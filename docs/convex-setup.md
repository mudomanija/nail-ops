# Convex setup

Convex stores the demo organizations, locations, calls, CRM sync attempts,
tickets, config changes, and regression evidence used by the public demo.

## Connect a development deployment

From the repository root, run:

```bash
npx convex dev
```

The first run is interactive. Sign in to Convex, then create or select the development project when prompted. Convex will create deployment-specific configuration, generate files under `convex/_generated`, and keep the backend functions synchronized while the command is running.

Do not invent or commit deployment URLs or keys. Environment files are ignored by Git in this repository.

To push the functions once and exit instead of keeping the watcher open, run:

```bash
npx convex dev --once
```

## Seed the existing mock data

After a development deployment is connected and the Convex functions have been pushed, run:

```bash
npm run seed
```

The seed mutation is intentionally disabled unless the Convex environment
variable `ALLOW_SEED_MUTATION` is set to `true`. Enable it only while seeding
trusted demo data, run `npm run seed`, then disable it again. Do not commit or
document deploy keys or secrets.

The seed mutation reads the arrays in `src/lib/mock-data.ts`. It upserts records
by their existing string `id`, so rerunning it refreshes the known mock records
without deleting unrelated records.

## Tables

- `organizations`
- `locations`
- `agents`
- `calls`
- `crmSyncAttempts`
- `tickets`
- `configChanges`
- `testScenarios`
- `testRuns`

Each table keeps the current mock-data field names. Relationships such as `organizationId`, `locationId`, `callId`, and `ticketId` remain readable string IDs for this phase.

## Queries

The public list queries live in `convex/opsData.ts`:

- `opsData:listOrganizations`
- `opsData:listLocations`
- `opsData:listAgents`
- `opsData:listCalls`
- `opsData:listCrmSyncAttempts`
- `opsData:listTickets`
- `opsData:listConfigChanges`
- `opsData:listTestScenarios`
- `opsData:listTestRuns`

Phase 8 will move the simulated call-processing workflow into backend writes. A later UI migration phase will replace page reads from `src/lib/mock-data.ts` with these Convex queries. Phase 7 intentionally does neither.
