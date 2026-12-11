import crypto from "crypto";

export const PLANS = {
  scout_pro: {
    id: "scout_pro",
    name: "BreakoutScout Pro",
    amountCents: 4900,
    currency: "USD",
    interval: "month",
  },
  agency_team: {
    id: "agency_team",
    name: "Agency Team Radar",
    amountCents: 14900,
    currency: "USD",
    interval: "month",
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
