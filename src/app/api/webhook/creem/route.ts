import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/creem";

export async function POST(request: Request) {
  const secret =
    process.env.CREEM_WEBHOOK_SECRET || "dev_breakoutscout_webhook_secret";
  const rawBody = await request.text();
  const signature =
    request.headers.get("creem-signature") ||
    request.headers.get("x-creem-signature");

  if (!verifyWebhookSignature(rawBody, signature, secret)) {
    console.warn(JSON.stringify({ level: "warn", event: "webhook_invalid_signature" }));
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let parsed: { eventType?: string; id?: string } = {};
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  console.log(JSON.stringify({ level: "info", event: "webhook_received", eventType: parsed.eventType || "checkout.completed", id: parsed.id || "evt_sandbox" }));
  return NextResponse.json({
    ok: true,
    received: parsed.eventType || "checkout.completed",
    id: parsed.id || "evt_sandbox",
  });
}
