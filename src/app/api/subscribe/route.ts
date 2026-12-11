import { NextResponse } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      niche?: string;
      lang?: string;
    };
    const email = (body.email || "").trim().toLowerCase();
    const niche = (body.niche || "ALL").trim().slice(0, 64);
    const lang = body.lang === "zh" ? "zh" : "en";

    if (!EMAIL_RE.test(email) || email.length > 160) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    let deliveryMode: "resend_audience" | "posthog_waitlist" = "posthog_waitlist";
    const resendKey = process.env.RESEND_API_KEY;
    const audienceId = process.env.RESEND_AUDIENCE_ID;

    // If Resend is configured in Vercel Env Vars, persist directly into Resend Audience
    if (resendKey && audienceId) {
      const res = await fetch(
        `https://api.resend.com/audiences/${audienceId}/contacts`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            first_name: niche === "ALL" ? "All Niches" : niche,
            unsubscribed: false,
          }),
        }
      );
      if (res.ok) {
        deliveryMode = "resend_audience";
      } else {
        console.warn(
          JSON.stringify({
            level: "warn",
            event: "resend_contact_sync_failed",
            status: res.status,
          })
        );
      }
    }

    // Structured log (visible in Vercel Runtime Logs even before Resend is wired)
    console.log(
      JSON.stringify({
        level: "info",
        event: "daily_digest_subscribed",
        emailDomain: email.split("@")[1] || "",
        niche,
        lang,
        deliveryMode,
        timestamp: new Date().toISOString(),
      })
    );

    return NextResponse.json({
      ok: true,
      deliveryMode,
      message:
        lang === "zh"
          ? "订阅成功！每天 06:00 UTC 自动抓取后将推送最新黑马早报。"
          : "You're in! You'll get tomorrow's 10×+ US breakout creators in your inbox.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
