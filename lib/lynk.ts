import { createHmac, timingSafeEqual } from "crypto";

export type LynkParsedPayload = {
  event: string | null;
  messageId: string | null;
  messageTitle: string | null;
  refId: string;
  email: string | null;
  amount: number | null;
  product: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const n = Number(value.trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export function parseLynkPayload(raw: unknown): {
  ok: true;
  data: LynkParsedPayload;
} | { ok: false } {
  const root = asRecord(raw);
  if (!root) return { ok: false };

  const data = asRecord(root.data);
  const messageData = asRecord(data?.message_data);
  if (!data || !messageData) return { ok: false };

  const refId = readString(messageData.refId);
  if (!refId) return { ok: false };

  const customer = asRecord(messageData.customer);
  const totals = asRecord(messageData.totals);
  const items = Array.isArray(messageData.items) ? messageData.items : [];
  const firstItem = asRecord(items[0]);

  return {
    ok: true,
    data: {
      event: readString(root.event),
      messageId: readString(data.message_id),
      messageTitle: readString(data.message_title),
      refId,
      email: readString(customer?.email),
      amount:
        readNumber(totals?.customerPay) ?? readNumber(totals?.grandTotal),
      product: readString(firstItem?.title),
    },
  };
}

// X-Lynk-Signature-V2: HMAC-SHA256(merchantKey, timestamp + "\n" + rawBody)
export function verifyLynkSignature(args: {
  timestamp: string;
  rawBody: string;
  merchantKey: string;
  signatureHeader: string;
  nowSeconds?: number;
}): boolean {
  const timestamp = args.timestamp.trim();
  if (!/^\d+$/.test(timestamp)) return false;

  const now = args.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(timestamp)) > 300) return false;

  const expected = createHmac("sha256", args.merchantKey)
    .update(timestamp)
    .update("\n")
    .update(args.rawBody)
    .digest();

  const providedHex = args.signatureHeader.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(providedHex)) return false;

  const provided = Buffer.from(providedHex, "hex");
  return timingSafeEqual(expected, provided);
}
