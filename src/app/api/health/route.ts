import { NextResponse } from "next/server";
import metrics from "../../../../data/pipeline_metrics.json";
import bilibili from "../../../../data/bilibili_snapshot.json";

export async function GET() {
  const payload = {
    ok: true,
    service: "breakoutscout",
    runtime: "nextjs-serverless",
    emailDigest: {
      resendConfigured: Boolean(process.env.RESEND_API_KEY),
      audienceConfigured: Boolean(process.env.RESEND_AUDIENCE_ID),
      fromConfigured: Boolean(process.env.RESEND_FROM_EMAIL),
    },
    sources: {
      youtube: metrics,
      bilibili: {
        status: "ok",
        editionDate: bilibili.editionDate,
        creatorsPublished: bilibili.totalCreators,
        unsignedCount: bilibili.unsignedCount,
        maxOutlier: bilibili.maxOutlier,
      },
    },
    timestamp: new Date().toISOString(),
  };
  console.log(
    JSON.stringify({
      level: "info",
      event: "health_check",
      youtubeCreators: metrics.creatorsPublished,
      bilibiliCreators: bilibili.totalCreators,
      quotaUsed: metrics.quotaUsed,
    })
  );
  return NextResponse.json(payload);
}
