import { NextResponse } from "next/server";

const ALLOWED_EXACT_HOSTS = new Set([
  "i.ytimg.com",
  "yt3.ggpht.com",
  "yt3.googleusercontent.com",
]);
const ALLOWED_HDSLB_RE = /^[a-z0-9-]+\.hdslb\.com$/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB hard cap

function isAllowedImageUrl(parsed: URL): boolean {
  if (parsed.protocol !== "https:") return false;
  if (parsed.port || parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase();
  return ALLOWED_EXACT_HOSTS.has(host) || ALLOWED_HDSLB_RE.test(host);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const target = searchParams.get("url");
  if (!target || target.length > 1024) {
    return NextResponse.json({ error: "Missing or invalid url" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  if (!isAllowedImageUrl(parsed)) {
    return NextResponse.json({ error: "Host not allowed" }, { status: 403 });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      redirect: "error", // Block open-redirect SSRF
      headers: {
        ...(ALLOWED_HDSLB_RE.test(parsed.hostname)
          ? { Referer: "https://www.bilibili.com/" }
          : {}),
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      },
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: "Upstream image error" }, { status: 502 });
    }

    const contentType = (upstream.headers.get("content-type") || "").toLowerCase();
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ error: "Upstream is not an image" }, { status: 415 });
    }

    const contentLen = Number(upstream.headers.get("content-length") || "0");
    if (contentLen > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    const buf = await upstream.arrayBuffer();
    if (buf.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return NextResponse.json({ error: "Fetch failed" }, { status: 502 });
  }
}
