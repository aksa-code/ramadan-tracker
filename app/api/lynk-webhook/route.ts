import { NextResponse } from "next/server";
import { LYNK_PAYLOAD_FIELD_KEYS, parseLynkPayload, verifyLynkSignature } from "@/lib/lynk";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const merchantKey = process.env.LYNK_MERCHANT_KEY;
  if (!merchantKey) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = parseLynkPayload(raw);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const sigHeader = req.headers.get(LYNK_PAYLOAD_FIELD_KEYS.signatureHeader) ?? "";
  const amountStr = parsed.data.amount === null ? "" : String(parsed.data.amount);
  const messageIdStr = parsed.data.messageId ?? "";

  const valid = verifyLynkSignature({
    amount: amountStr,
    refId: parsed.data.refId,
    messageId: messageIdStr,
    merchantKey,
    signatureHeader: sigHeader,
  });
  if (!valid) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Idempotent by message_id or ref_id
  if (parsed.data.messageId) {
    const { data: existingByMsg, error: msgErr } = await supabase
      .from("purchases")
      .select("id")
      .eq("message_id", parsed.data.messageId)
      .maybeSingle();
    if (!msgErr && existingByMsg) {
      return NextResponse.json({ ok: true });
    }
  }
  {
    const { data: existingByRef, error: refErr } = await supabase
      .from("purchases")
      .select("id")
      .eq("ref_id", parsed.data.refId)
      .maybeSingle();
    if (!refErr && existingByRef) {
      return NextResponse.json({ ok: true });
    }
  }

  const emailNorm = parsed.data.email
    ? parsed.data.email.trim().toLowerCase()
    : null;
  // TODO: jika payload tidak memuat email, pembelian tersimpan tanpa email dan tidak bisa diklaim otomatis/manual.

  const { data: inserted, error: insErr } = await supabase
    .from("purchases")
    .insert({
      ref_id: parsed.data.refId,
      message_id: parsed.data.messageId,
      email: emailNorm,
      amount: parsed.data.amount,
      product: parsed.data.product,
    })
    .select("id,email")
    .maybeSingle();
  if (insErr) {
    if (insErr.code === "23505") return NextResponse.json({ ok: true });
    console.error("lynk-webhook insert error:", insErr.code);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  if (!inserted) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  if (emailNorm) {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", emailNorm)
        .maybeSingle();
      if (profile?.id) {
        await supabase.from("profiles").update({ is_premium: true }).eq("id", profile.id);
        await supabase.from("purchases").update({ claimed_by: profile.id }).eq("id", inserted.id);
      }
    } catch {
      // pembelian sudah tersimpan; biarkan diklaim manual lewat /klaim
    }
  }

  return NextResponse.json({ ok: true });
}
