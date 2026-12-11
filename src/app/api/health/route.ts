import { NextResponse } from "next/server";
import metrics from "../../../../data/pipeline_metrics.json";
import bilibili from "../../../../data/bilibili_snapshot.json";

export async function GET() {
  const payload = {
    ok: true,
    service: "breakoutscout",
    runtime: "nextjs-serverless",
    creemMode: process.env.CREEM_API_KEY ? "live" : "sandbox",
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
