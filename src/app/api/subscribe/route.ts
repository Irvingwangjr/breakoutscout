import { NextResponse } from "next/server";
import { buildTodayDigestEmail } from "@/lib/digest";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POSTHOG_KEY =
  process.env.NEXT_PUBLIC_POSTHOG_KEY ||
  "phc_wuxeoVZSA3twTB3ddU3UYkeCtrNi8eLyspp3ybBCTduc";
const OWNER_BACKUP_EMAIL = (
  process.env.DIGEST_OWNER_EMAIL || "irvingwang@qq.com"
).trim();

async function persistToPostHogServer(
  email: string,
  niche: string,
  lang: string
): Promise<boolean> {
  try {
    const res = await fetch("https://us.i.posthog.com/capture/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: POSTHOG_KEY,
        event: "daily_digest_subscribed_server",
        distinct_id: email,
        properties: {
          app: "breakoutscout-web",
          email,
          preferred_niche: niche,
          lang,
          $set: {
            email,
            preferred_niche: niche,
            lang,
            subscribed_source: "breakoutscout-web",
            subscribed_at: new Date().toISOString(),
          },
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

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

    // 1. Always persist server-side to PostHog People DB (immune to browser ad-blockers)
    const posthogSaved = await persistToPostHogServer(email, niche, lang);

    let audienceSynced = false;
    let instantEmailSent = false;
    let ownerNotified = false;
    let resendError: string | null = null;

    if (resendKey) {
      // 2. Sync to Resend Audience when configured with Full-Access key + Audience ID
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

      // 3. Immediately send TODAY'S Top 10 US Breakout Creators digest to the subscriber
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
        // 4. Fail-safe backup: email subscriber lead to owner inbox (always allowed by Resend even pre-domain)
        if (OWNER_BACKUP_EMAIL && email !== OWNER_BACKUP_EMAIL) {
          const notifyRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: "BreakoutScout Leads <onboarding@resend.dev>",
              to: [OWNER_BACKUP_EMAIL],
              subject: `[BreakoutScout Lead] ${email} (${niche})`,
              html: `<p><strong>New BreakoutScout Daily Digest Subscriber</strong></p><ul><li>Email: <code>${email}</code></li><li>Niche: ${niche}</li><li>Lang: ${lang}</li><li>PostHog Saved: ${posthogSaved}</li><li>Time: ${new Date().toISOString()}</li></ul>`,
            }),
          });
          ownerNotified = notifyRes.ok;
        }
      }
    }

    const deliveryMode = instantEmailSent
      ? "resend_instant_sent"
      : audienceSynced
      ? "resend_audience_queued"
      : ownerNotified
      ? "posthog_and_owner_inbox"
      : "posthog_server_saved";

    console.log(
      JSON.stringify({
        level: "info",
        event: "daily_digest_subscribed",
        emailDomain: email.split("@")[1] || "",
        niche,
        lang,
        deliveryMode,
        posthogSaved,
        instantEmailSent,
        audienceSynced,
        ownerNotified,
        resendError,
        timestamp: new Date().toISOString(),
      })
    );

    const message = instantEmailSent
      ? lang === "zh"
        ? "已立刻发送今天的 Top 10 黑马早报到你邮箱！后续每天 06:00 UTC 自动推送。"
        : "Sent! Check your inbox right now for today's Top 10 rising creators — plus daily updates every morning."
      : lang === "zh"
      ? "订阅成功！已保存你的邮箱，今天完整列表可先点右上角直接免费下载 CSV。"
      : "You're in! Email saved for the daily digest — and you can download today's full CSV right now above.";

    return NextResponse.json({
      ok: true,
      deliveryMode,
      posthogSaved,
      instantEmailSent,
      ownerNotified,
      message,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
