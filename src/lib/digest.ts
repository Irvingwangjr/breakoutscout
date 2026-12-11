import youtubeData from "../../data/creators_snapshot.json";
import type { CreatorRecord, CreatorSnapshot } from "./types";

const TIER1 = new Set(["US", "GB", "CA", "AU", "NZ", "DE", "FR", "NL", "SE", "IE", "IT"]);

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function buildTodayDigestEmail(niche = "ALL"): {
  subject: string;
  html: string;
  editionDate: string;
  count: number;
} {
  const snapshot = youtubeData as CreatorSnapshot;
  const edition = snapshot.editionDate || "Today";
  let pool: CreatorRecord[] = [...snapshot.creators];

  if (niche && niche !== "ALL") {
    const matched = pool.filter(
      (c) => c.niche.toLowerCase() === niche.toLowerCase() || (c.nicheZh || "") === niche
    );
    if (matched.length >= 3) {
      pool = matched;
    }
  }

  pool.sort((a, b) => {
    const aT1 = TIER1.has(a.country) ? 1 : 0;
    const bT1 = TIER1.has(b.country) ? 1 : 0;
    if (aT1 !== bT1) return bT1 - aT1;
    const aUn = a.agencyStatus !== "managed" ? 1 : 0;
    const bUn = b.agencyStatus !== "managed" ? 1 : 0;
    if (aUn !== bUn) return bUn - aUn;
    return b.outlierScore - a.outlierScore;
  });

  const top10 = pool.slice(0, 10);
  const topMult = top10[0]?.outlierScore ?? 0;
  const nicheLabel = niche && niche !== "ALL" ? ` · ${niche}` : "";
  const subject = `BreakoutScout (${edition}${nicheLabel}): Top ${top10.length} Rising Unsigned YouTube Creators — up to ${topMult}×`;

  const rowsHtml = top10
    .map((c, idx) => {
      const emailHtml = c.publicEmail
        ? `<a href="mailto:${esc(c.publicEmail)}" style="color:#047857;font-family:monospace;text-decoration:none;font-weight:600;">${esc(c.publicEmail)}</a>`
        : `<span style="color:#64748b;">No public email listed</span>`;
      return `
        <tr>
          <td style="padding:16px 0;border-bottom:1px solid #e2e8f0;">
            <div style="font-size:12px;color:#64748b;margin-bottom:4px;">
              <strong style="color:#0f172a;">#${idx + 1} ${esc(c.name)}</strong> · ${fmtNum(c.subscribers)} subs · ${esc(c.niche)} · ${esc(c.country)}
              <span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:#fff7ed;color:#c2410c;font-weight:700;font-family:monospace;">
                ${c.outlierScore}× Outlier
              </span>
            </div>
            <div style="font-size:15px;font-weight:700;margin-bottom:4px;">
              <a href="${esc(c.breakoutVideo.url)}" style="color:#0f172a;text-decoration:none;">${esc(c.breakoutVideo.title)}</a>
            </div>
            <div style="font-size:12px;color:#475569;margin-bottom:6px;">
              ${fmtNum(c.breakoutViews)} views (median ${fmtNum(c.medianViews)}) · ${c.engagementRate}% engagement · ${esc(c.hookInsight)}
            </div>
            <div style="font-size:12px;">
              Direct Email: ${emailHtml} &nbsp;|&nbsp; <a href="${esc(c.channelUrl)}" style="color:#0284c7;text-decoration:none;">Channel ↗</a>
            </div>
          </td>
        </tr>`;
    })
    .join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr>
        <td align="center">
          <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
            <tr>
              <td>
                <div style="font-size:12px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:0.08em;">
                  BreakoutScout · Daily Free US Radar · ${esc(edition)}
                </div>
                <h1 style="margin:8px 0 6px;font-size:22px;line-height:1.25;color:#0f172a;">
                  Today's Top ${top10.length} Unsigned Rising YouTube Creators${esc(nicheLabel)}
                </h1>
                <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#475569;">
                  Welcome! Here is today's edition right away. All ${snapshot.totalCreators} ranked channels and ${snapshot.directEmailCount} verified public emails are live and 100% free on
                  <a href="https://breakoutscout.vercel.app/" style="color:#0f172a;font-weight:600;">breakoutscout.vercel.app</a>.
                </p>
              </td>
            </tr>
            ${rowsHtml}
            <tr>
              <td style="padding-top:20px;text-align:center;">
                <a href="https://breakoutscout.vercel.app/" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#0f172a;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;">
                  Browse All ${snapshot.totalCreators} Creators &amp; Download Full CSV →
                </a>
                <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;">
                  Sent by BreakoutScout · 100% public YouTube Data API analytics · Reply anytime to request a niche or unsubscribe.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, editionDate: edition, count: top10.length };
}
