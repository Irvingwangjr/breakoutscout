import crypto from "crypto";

export const PLANS = {
  early_pro: {
    id: "early_pro",
    name: "Early Bird Pro",
    amountCents: 900,
    currency: "USD",
    interval: "month",
  },
  full_csv_pack: {
    id: "full_csv_pack",
    name: "Today's Top 100 CSV + Emails Pack",
    amountCents: 1900,
    currency: "USD",
    interval: "once",
  },
} as const;

export type PlanKey = keyof typeof PLANS;

export function signWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature || !secret) return false;
  const expected = signWebhookPayload(payload, secret);
  const cleanSig = signature.replace(/^sha256=/, "").trim();
  const a = Buffer.from(cleanSig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
