import { NextResponse } from "next/server";
import metrics from "../../../../data/pipeline_metrics.json";

export async function GET() {
  const payload = {
    ok: true,
    service: "breakoutscout",
    runtime: "nextjs-serverless",
    creemMode: process.env.CREEM_API_KEY ? "live" : "sandbox",
    pipeline: metrics,
    timestamp: new Date().toISOString(),
  };
  console.log(JSON.stringify({ level: "info", event: "health_check", creatorsPublished: metrics.creatorsPublished, quotaUsed: metrics.quotaUsed }));
  return NextResponse.json(payload);
}
