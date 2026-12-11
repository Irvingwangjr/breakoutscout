import { NextResponse } from "next/server";
import snapshot from "../../../../data/creators_snapshot.json";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "breakoutscout",
    runtime: "nextjs-serverless",
    creemMode: process.env.CREEM_API_KEY ? "live" : "sandbox",
    creatorsTracked: snapshot.totalCreators,
    unsignedCount: snapshot.unsignedCount,
    snapshotGeneratedAt: snapshot.generatedAt,
    timestamp: new Date().toISOString(),
  });
}
