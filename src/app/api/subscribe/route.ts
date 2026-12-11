import { NextResponse } from "next/server";
import { buildTodayDigestEmail } from "@/lib/digest";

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

    const resendKey = (process.env.RESEND_API_KEY || "").trim();
    const audienceId = (process.env.RESEND_AUDIENCE_ID || "").trim();
    const fromEmail = (
      process.env.RESEND_FROM_EMAIL || "BreakoutScout <onboarding@resend.dev>"
    ).trim();

    let audienceSynced = false;
    let instantEmailSent = false;
    let resendError: string | null = null;

    if (resendKey) {
      // 1. Add contact to Resend Audience for automated daily 06:00 UTC sends
      if (audienceId) {
        const contactRes = await fetch(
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
        audienceSynced = contactRes.ok;
      }

      // 2. Immediately send TODAY'S Top 10 US Breakout Creators digest!
      const digest = buildTodayDigestEmail(niche);
      const sendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: digest.subject,
          html: digest.html,
        }),
      });

      if (sendRes.ok) {
        instantEmailSent = true;
      } else {
        const errText = await sendRes.text().catch(() => "");
        resendError = `HTTP ${sendRes.status}: ${errText.slice(0, 160)}`;
        console.warn(
          JSON.stringify({
            level: "warn",
            event: "resend_instant_send_failed",
            status: sendRes.status,
            detail: errText.slice(0, 160),
          })
        );
      }
    }

    const deliveryMode = instantEmailSent
      ? "resend_instant_sent"
      : audienceSynced
      ? "resend_audience_queued"
      : "posthog_waitlist";

    console.log(
      JSON.stringify({
        level: "info",
        event: "daily_digest_subscribed",
        emailDomain: email.split("@")[1] || "",
        niche,
        lang,
        deliveryMode,
        instantEmailSent,
        audienceSynced,
        resendError,
        timestamp: new Date().toISOString(),
      })
    );

    const message = instantEmailSent
      ? lang === "zh"
        ? "已立刻发送今天的 Top 10 黑马早报到你邮箱！后续每天 06:00 UTC 自动推送。"
        : "Sent! Check your inbox right now for today's Top 10 rising creators — plus daily updates every morning."
      : lang === "zh"
      ? "订阅成功！发信域名就绪后即刻推送，今天完整列表可先点右上角直接免费下载 CSV。"
      : "You're in! Today's digest is queued — and you can grab today's full CSV right now above.";

    return NextResponse.json({
      ok: true,
      deliveryMode,
      instantEmailSent,
      message,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
