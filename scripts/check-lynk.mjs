import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseLynkPayload, verifyLynkSignature } from "../lib/lynk.ts";

const merchantKey = "test-merchant-key";
const amount = "50000";
const refId = "REF-123";
const messageId = "MSG-456";

const validSig = createHash("sha256")
  .update(amount + refId + messageId + merchantKey, "utf8")
  .digest("hex");

// Signature benar
assert.equal(
  verifyLynkSignature({
    amount,
    refId,
    messageId,
    merchantKey,
    signatureHeader: validSig,
  }),
  true
);

// Signature salah (panjang sama)
const wrongSig = (validSig[0] === "a" ? "b" : "a") + validSig.slice(1);
assert.equal(
  verifyLynkSignature({
    amount,
    refId,
    messageId,
    merchantKey,
    signatureHeader: wrongSig,
  }),
  false
);

// Panjang beda
assert.equal(
  verifyLynkSignature({
    amount,
    refId,
    messageId,
    merchantKey,
    signatureHeader: validSig.slice(0, 10),
  }),
  false
);

// parseLynkPayload: field lengkap
const full = parseLynkPayload({
  ref_id: "REF-123",
  message_id: "MSG-456",
  email: "user@example.com",
  amount: 50000,
  product: "Akses Premium",
});
assert.equal(full.ok, true);
if (full.ok) {
  assert.equal(full.data.refId, "REF-123");
  assert.equal(full.data.messageId, "MSG-456");
  assert.equal(full.data.email, "user@example.com");
  assert.equal(full.data.amount, 50000);
  assert.equal(full.data.product, "Akses Premium");
}

// parseLynkPayload: field opsional hilang
const minimal = parseLynkPayload({ refId: "REF-999" });
assert.equal(minimal.ok, true);
if (minimal.ok) {
  assert.equal(minimal.data.refId, "REF-999");
  assert.equal(minimal.data.messageId, null);
  assert.equal(minimal.data.email, null);
  assert.equal(minimal.data.amount, null);
  assert.equal(minimal.data.product, null);
}

// parseLynkPayload: field wajib (refId) hilang atau bukan objek
assert.equal(parseLynkPayload({ email: "user@example.com" }).ok, false);
assert.equal(parseLynkPayload(null).ok, false);
assert.equal(parseLynkPayload("invalid").ok, false);

console.log("check:lynk OK");
