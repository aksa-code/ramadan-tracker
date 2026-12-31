import assert from "node:assert/strict";
import { parseLynkPayload, verifyLynkSignature } from "../lib/lynk.ts";

const merchantKey = "lynk-test-merchant-key";
const timestamp = "1795400000";
const rawBody =
  '{"event": "payment.received", "data": {"message_id": "API_CALL_1795400000000000_1234567", "message_data": {"refId": "0481f96ff032bb60b704c9f140f93c91", "totals": {"grandTotal": 59000}}}}';
const validSig =
  "89bd033c4cb5f854981e321a91eca5cb19bc100de09df73358dc6d1b0c9f8f0a";

assert.equal(
  verifyLynkSignature({
    timestamp,
    rawBody,
    merchantKey,
    signatureHeader: validSig,
    nowSeconds: 1795400000,
  }),
  true
);

const wrongSig = (validSig[0] === "a" ? "b" : "a") + validSig.slice(1);
assert.equal(
  verifyLynkSignature({
    timestamp,
    rawBody,
    merchantKey,
    signatureHeader: wrongSig,
    nowSeconds: 1795400000,
  }),
  false
);

assert.equal(
  verifyLynkSignature({
    timestamp,
    rawBody: rawBody.replace("59000", "60000"),
    merchantKey,
    signatureHeader: validSig,
    nowSeconds: 1795400000,
  }),
  false
);

assert.equal(
  verifyLynkSignature({
    timestamp,
    rawBody,
    merchantKey,
    signatureHeader: validSig,
    nowSeconds: 1795400301,
  }),
  false
);

const full = parseLynkPayload({
  event: "payment.received",
  data: {
    message_id: "MSG-456",
    message_title: "Pembayaran diterima",
    message_data: {
      refId: "REF-123",
      customer: { email: "user@example.com" },
      items: [{ title: "Akses Premium" }],
      totals: { customerPay: 50000, grandTotal: 45000 },
    },
  },
});
assert.equal(full.ok, true);
if (full.ok) {
  assert.equal(full.data.event, "payment.received");
  assert.equal(full.data.refId, "REF-123");
  assert.equal(full.data.messageId, "MSG-456");
  assert.equal(full.data.messageTitle, "Pembayaran diterima");
  assert.equal(full.data.email, "user@example.com");
  assert.equal(full.data.amount, 50000);
  assert.equal(full.data.product, "Akses Premium");
}

const minimal = parseLynkPayload({
  event: "payment.received",
  data: { message_id: "MSG-1", message_data: { refId: "REF-999" } },
});
assert.equal(minimal.ok, true);
if (minimal.ok) {
  assert.equal(minimal.data.refId, "REF-999");
  assert.equal(minimal.data.messageId, "MSG-1");
  assert.equal(minimal.data.messageTitle, null);
  assert.equal(minimal.data.email, null);
  assert.equal(minimal.data.amount, null);
  assert.equal(minimal.data.product, null);
}

assert.equal(parseLynkPayload({ ref_id: "REF-123" }).ok, false);
assert.equal(
  parseLynkPayload({
    data: { message_data: { email: "user@example.com" } },
  }).ok,
  false
);
assert.equal(parseLynkPayload(null).ok, false);
assert.equal(parseLynkPayload("invalid").ok, false);

console.log("check:lynk OK");
