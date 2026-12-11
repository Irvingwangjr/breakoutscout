import { NextResponse } from "next/server";
import { PLANS, type PlanKey } from "@/lib/creem";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { plan?: string };
    const planKey = body.plan as PlanKey | undefined;
    if (!planKey || !(planKey in PLANS)) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }
    const plan = PLANS[planKey];
    const origin = new URL(request.url).origin;

    const creemApiKey = process.env.CREEM_API_KEY;
    const productId =
      planKey === "scout_pro"
        ? process.env.CREEM_PRODUCT_SCOUT_PRO
        : process.env.CREEM_PRODUCT_AGENCY_TEAM;

    if (creemApiKey && productId) {
      const res = await fetch("https://api.creem.io/v1/checkouts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": creemApiKey,
        },
        body: JSON.stringify({
          product_id: productId,
          success_url: `${origin}/?checkout=success&plan=${planKey}`,
        }),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: "Upstream Creem checkout failed" },
          { status: 502 }
        );
      }
      const data = (await res.json()) as { checkout_url?: string };
      return NextResponse.json({ checkoutUrl: data.checkout_url, mode: "live" });
    }

    return NextResponse.json({
      checkoutUrl: `${origin}/checkout/sandbox?plan=${plan.id}&amount=${(
        plan.amountCents / 100
      ).toFixed(2)}`,
      mode: "sandbox",
    });
  } catch {
    return NextResponse.json({ error: "Malformed request" }, { status: 400 });
  }
}
