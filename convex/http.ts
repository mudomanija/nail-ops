import { httpRouter } from "convex/server";

import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { processSimulatedCall } from "../src/lib/process-simulated-call";
import { normalizeRetellCallAnalyzed } from "../src/lib/retell-normalizer";
import {
  isUnsignedRetellWebhookAllowed,
  verifyRetellWebhookSignature,
} from "../src/lib/retell-webhook-signature";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const http = httpRouter();

http.route({
  path: "/retell/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const allowUnsigned = isUnsignedRetellWebhookAllowed(
      process.env.RETELL_WEBHOOK_ALLOW_UNSIGNED,
    );

    if (!allowUnsigned) {
      // Headers.get is case-insensitive, as required by the Fetch API.
      const signatureHeader = request.headers.get("X-Retell-Signature");
      const verification = await verifyRetellWebhookSignature({
        rawBody,
        signatureHeader,
        apiKey: process.env.RETELL_API_KEY,
      });

      console.info("[retell-webhook-signature]", {
        signatureHeaderExists: signatureHeader !== null,
        timestampAgeMs: verification.timestampAgeMs ?? null,
        reason: verification.reason,
      });

      if (!verification.ok) {
        return jsonResponse(
          {
            status: "rejected",
            error: "Invalid Retell webhook signature.",
          },
          401,
        );
      }
    }

    try {
      const payload = JSON.parse(rawBody);
      const normalizedInput = normalizeRetellCallAnalyzed(payload);
      const processedCall = processSimulatedCall(normalizedInput);

      const result = await ctx.runMutation(internal.opsData.ingestProcessedCall, {
        normalizedInput,
        processedCall,
        rawPayload: payload,
        ingestedAt: new Date().toISOString(),
      });

      return jsonResponse(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid webhook payload.";

      return jsonResponse(
        {
          status: "rejected",
          error: message,
        },
        400,
      );
    }
  }),
});

export default http;
