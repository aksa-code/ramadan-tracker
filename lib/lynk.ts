import { timingSafeEqual, createHash } from "crypto";

// TODO: verifikasi ke dokumentasi Lynk sebelum deploy.
// Semua nama field payload di bawah ini sementara, sesuaikan setelah dokumentasi dikonfirmasi.
export const LYNK_PAYLOAD_FIELD_KEYS = {
  // identifier unik event/webhook (jika ada)
  messageId: ["message_id", "messageId", "id", "event_id", "eventId"],
  // id referensi pesanan
  refId: ["ref_id", "refId", "reference_id", "referenceId", "order_id", "orderId"],
  // email pembeli
  email: ["email", "buyer_email", "buyerEmail", "customer_email", "customerEmail"],
  // jumlah pembayaran
  amount: ["amount", "total", "total_amount", "totalAmount", "price"],
  // nama produk (opsional)
  product: ["product", "product_name", "productName", "item_name", "itemName"],
  // header signature
  signatureHeader: "x-lynk-signature",
} as const;

export type LynkParsedPayload = {
  messageId: string | null;
  refId: string;
  email: string | null;
  amount: number | null;
  product: string | null;
};

function readStringField(
  raw: Record<string, unknown>,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const v = raw[key];
    if (typeof v === "string" && v.trim().length > 0) return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  return null;
}

function readAmountField(
  raw: Record<string, unknown>,
  keys: readonly string[]
): number | null {
  for (const key of keys) {
    const v = raw[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const n = Number(v.trim());
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

// Parser defensif: hanya mengeluarkan field yang dikenali; field lain diabaikan.
export function parseLynkPayload(raw: unknown): {
  ok: true;
  data: LynkParsedPayload;
} | { ok: false } {
  if (typeof raw !== "object" || raw === null) return { ok: false };
  const obj = raw as Record<string, unknown>;

  const refId = readStringField(obj, LYNK_PAYLOAD_FIELD_KEYS.refId);
  if (!refId) return { ok: false };

  const messageId = readStringField(obj, LYNK_PAYLOAD_FIELD_KEYS.messageId);
  const email = readStringField(obj, LYNK_PAYLOAD_FIELD_KEYS.email);
  const amount = readAmountField(obj, LYNK_PAYLOAD_FIELD_KEYS.amount);
  const product = readStringField(obj, LYNK_PAYLOAD_FIELD_KEYS.product);

  return {
    ok: true,
    data: { messageId, refId, email, amount, product },
  };
}

// Verifikasi murni: SHA-256(amount + refId + message_id + merchantKey)
export function verifyLynkSignature(args: {
  amount: string;
  refId: string;
  messageId: string;
  merchantKey: string;
  signatureHeader: string;
}): boolean {
  const raw =
    args.amount + args.refId + args.messageId + args.merchantKey;
  const expected = createHash("sha256").update(raw, "utf8").digest();
  const providedHex = args.signatureHeader.trim().toLowerCase();

  let provided: Buffer;
  try {
    provided = Buffer.from(providedHex, "hex");
  } catch {
    return false;
  }
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(expected, provided);
}
