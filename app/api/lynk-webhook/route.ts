import { NextResponse } from "next/server";
import { catatAktivitas } from "@/lib/audit";
import { parseLynkPayload, verifyLynkSignature } from "@/lib/lynk";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const merchantKey = process.env.LYNK_MERCHANT_KEY;
  if (!merchantKey) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    await catatAktivitas({
      jenis: "webhook",
      sukses: false,
      detail: "body tidak terbaca",
    });
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const timestamp = req.headers.get("x-lynk-timestamp") ?? "";
  const signature = req.headers.get("x-lynk-signature-v2") ?? "";
  const valid = verifyLynkSignature({
    timestamp,
    rawBody,
    merchantKey,
    signatureHeader: signature,
  });
  if (!valid) {
    await catatAktivitas({
      jenis: "webhook",
      sukses: false,
      detail: "signature tidak valid",
    });
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(rawBody);
  } catch {
    await catatAktivitas({
      jenis: "webhook",
      sukses: false,
      detail: "payload bukan JSON",
    });
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = parseLynkPayload(raw);
  if (!parsed.ok) {
    await catatAktivitas({
      jenis: "webhook",
      sukses: false,
      detail: "payload tidak sesuai",
    });
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (parsed.data.messageTitle === "TEST Webhook POST") {
    return NextResponse.json({ ok: true });
  }
  if (parsed.data.event !== "payment.received") {
    return NextResponse.json({ ok: true });
  }

  const supabase = createAdminClient();
  const emailNorm = parsed.data.email
    ? parsed.data.email.trim().toLowerCase()
    : null;

  const { error: insErr } = await supabase.from("purchases").insert({
    ref_id: parsed.data.refId,
    message_id: parsed.data.messageId,
    email: emailNorm,
    amount: parsed.data.amount,
    product: parsed.data.product,
  });

  if (insErr) {
    if (insErr.code === "23505") return NextResponse.json({ ok: true });
    console.error("lynk-webhook insert error:", insErr.code);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
