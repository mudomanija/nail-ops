import { describe, expect, it } from "vitest";

import {
  createRetellWebhookSignature,
  isUnsignedRetellWebhookAllowed,
  verifyRetellWebhookSignature,
} from "./retell-webhook-signature";

const rawBody = JSON.stringify({
  event: "call_analyzed",
  call: { call_id: "retell_test_001" },
});
const apiKey = "test_retell_api_key";
const timestamp = "1767225600000";
const nowMs = 1767225600000;

describe("verifyRetellWebhookSignature", () => {
  it("only allows unsigned webhook bypass when the env value is exactly true", () => {
    expect(isUnsignedRetellWebhookAllowed("true")).toBe(true);
    expect(isUnsignedRetellWebhookAllowed("TRUE")).toBe(false);
    expect(isUnsignedRetellWebhookAllowed("1")).toBe(false);
    expect(isUnsignedRetellWebhookAllowed(undefined)).toBe(false);
  });

  it("accepts a valid signature", async () => {
    const signature = await createRetellWebhookSignature(
      rawBody,
      timestamp,
      apiKey,
    );

    await expect(
      verifyRetellWebhookSignature({
        rawBody,
        signatureHeader: signature,
        apiKey,
        nowMs,
      }),
    ).resolves.toEqual({
      ok: true,
      reason: "verified",
      timestampAgeMs: 0,
    });
  });

  it("rejects an invalid digest", async () => {
    await expect(
      verifyRetellWebhookSignature({
        rawBody,
        signatureHeader: `v=${timestamp},d=${"0".repeat(64)}`,
        apiKey,
        nowMs,
      }),
    ).resolves.toEqual({
      ok: false,
      reason: "digest_mismatch",
      timestampAgeMs: 0,
    });
  });

  it("rejects an old timestamp in milliseconds", async () => {
    const oldTimestamp = "1767225000000";
    const signature = await createRetellWebhookSignature(
      rawBody,
      oldTimestamp,
      apiKey,
    );

    await expect(
      verifyRetellWebhookSignature({
        rawBody,
        signatureHeader: signature,
        apiKey,
        nowMs,
      }),
    ).resolves.toEqual({
      ok: false,
      reason: "timestamp_out_of_range",
      timestampAgeMs: 600000,
    });
  });

  it("rejects a malformed signature", async () => {
    await expect(
      verifyRetellWebhookSignature({
        rawBody,
        signatureHeader: `timestamp=${timestamp},digest=${"0".repeat(64)}`,
        apiKey,
        nowMs,
      }),
    ).resolves.toEqual({
      ok: false,
      reason: "malformed_signature",
    });
  });

  it("rejects a missing signature", async () => {
    await expect(
      verifyRetellWebhookSignature({
        rawBody,
        signatureHeader: null,
        apiKey,
        nowMs,
      }),
    ).resolves.toEqual({
      ok: false,
      reason: "missing_signature",
    });
  });
});
