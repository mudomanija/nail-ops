const RETELL_SIGNATURE_WINDOW_MS = 5 * 60 * 1000;

type VerifyRetellSignatureArgs = {
  rawBody: string;
  signatureHeader: string | null;
  apiKey: string | undefined;
  nowMs?: number;
};

type ParsedRetellSignature = {
  timestamp: string;
  digest: string;
};

export type RetellSignatureVerificationReason =
  | "missing_signature"
  | "malformed_signature"
  | "missing_api_key"
  | "timestamp_out_of_range"
  | "digest_mismatch"
  | "verified";

export type RetellSignatureVerificationResult =
  | {
      ok: true;
      reason: "verified";
      timestampAgeMs: number;
    }
  | {
      ok: false;
      reason: Exclude<RetellSignatureVerificationReason, "verified">;
      timestampAgeMs?: number;
    };

export function isUnsignedRetellWebhookAllowed(value: string | undefined) {
  return value === "true";
}

function parseSignatureHeader(
  signatureHeader: string,
): ParsedRetellSignature | undefined {
  const match = /^v=(\d+),d=([a-fA-F0-9]{64})$/.exec(signatureHeader);

  if (!match) {
    return undefined;
  }

  return { timestamp: match[1], digest: match[2] };
}

function hexToBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);

  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }

  return bytes;
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) {
    return false;
  }

  let difference = 0;

  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }

  return difference === 0;
}

async function hmacSha256Hex(message: string, apiKey: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(apiKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message),
  );

  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function createRetellWebhookSignature(
  rawBody: string,
  timestamp: string,
  apiKey: string,
) {
  const digest = await hmacSha256Hex(`${rawBody}${timestamp}`, apiKey);

  return `v=${timestamp},d=${digest}`;
}

export async function verifyRetellWebhookSignature({
  rawBody,
  signatureHeader,
  apiKey,
  nowMs = Date.now(),
}: VerifyRetellSignatureArgs): Promise<RetellSignatureVerificationResult> {
  if (!signatureHeader) {
    return { ok: false, reason: "missing_signature" };
  }

  const parsed = parseSignatureHeader(signatureHeader);

  if (!parsed) {
    return { ok: false, reason: "malformed_signature" };
  }

  const timestampMs = Number(parsed.timestamp);
  const timestampAgeMs = nowMs - timestampMs;

  if (
    !Number.isSafeInteger(timestampMs) ||
    timestampMs <= 0 ||
    Math.abs(timestampAgeMs) > RETELL_SIGNATURE_WINDOW_MS
  ) {
    return {
      ok: false,
      reason: "timestamp_out_of_range",
      ...(Number.isSafeInteger(timestampAgeMs) ? { timestampAgeMs } : {}),
    };
  }

  if (!apiKey) {
    return { ok: false, reason: "missing_api_key", timestampAgeMs };
  }

  const expectedSignature = await hmacSha256Hex(
    `${rawBody}${parsed.timestamp}`,
    apiKey,
  );

  const provided = hexToBytes(parsed.digest.toLowerCase());
  const expected = hexToBytes(expectedSignature);

  if (!constantTimeEqual(provided, expected)) {
    return { ok: false, reason: "digest_mismatch", timestampAgeMs };
  }

  return { ok: true, reason: "verified", timestampAgeMs };
}
