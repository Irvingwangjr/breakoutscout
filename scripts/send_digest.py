#!/usr/bin/env python3
"""
BreakoutScout Daily Email Digest Generator & Sender (Resend API)
- Reads today's data/creators_snapshot.json
- Renders a crisp HTML digest of the Top 10 US/Tier-1 10x+ rising unsigned creators
- Usage:
    python3 scripts/send_digest.py --preview   # writes data/digest_preview.html
    RESEND_API_KEY=... RESEND_FROM_EMAIL="BreakoutScout <digest@yourdomain.com>" \
      RESEND_AUDIENCE_ID=... python3 scripts/send_digest.py --send
"""

import argparse
import html
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT_PATH = ROOT / "data" / "creators_snapshot.json"
PREVIEW_PATH = ROOT / "data" / "digest_preview.html"
TIER1 = {"US", "GB", "CA", "AU", "NZ", "DE", "FR", "NL", "SE", "IE", "IT"}


def fmt_num(n: int) -> str:
    if n >= 1_000_000:
        return f"{n / 1_000_000:.1f}M"
    if n >= 1_000:
        return f"{n / 1_000:.1f}K"
    return str(n)


def build_digest_html(snapshot: dict) -> tuple[str, str]:
    edition = snapshot.get("editionDate", "Today")
    creators = snapshot.get("creators", [])

    # Prioritize Tier-1 + unsigned highest-outlier breakouts for US morning digest
    def rank_key(c: dict):
        is_t1 = 1 if c.get("country") in TIER1 else 0
        is_unsigned = 1 if c.get("agencyStatus") != "managed" else 0
        return (-is_t1, -is_unsigned, -float(c.get("outlierScore", 0)))

    top10 = sorted(creators, key=rank_key)[:10]
    top_mult = top10[0]["outlierScore"] if top10 else 0
    subject = f"BreakoutScout ({edition}): {len(top10)} Rising Unsigned YouTube Creators — up to {top_mult}× Outlier"

    rows_html = []
    for idx, c in enumerate(top10, 1):
        name = html.escape(c.get("name", ""))
        niche = html.escape(c.get("niche", ""))
        country = html.escape(c.get("country", "US"))
        title = html.escape(c.get("breakoutVideo", {}).get("title", ""))
        vid_url = html.escape(c.get("breakoutVideo", {}).get("url", ""))
        chan_url = html.escape(c.get("channelUrl", ""))
        email = c.get("publicEmail")
        email_html = (
            f'<a href="mailto:{html.escape(email)}" style="color:#047857;font-family:monospace;text-decoration:none;font-weight:600;">{html.escape(email)}</a>'
            if email
            else '<span style="color:#64748b;">No public email listed</span>'
        )
        hook = html.escape(c.get("hookInsight", ""))
        rows_html.append(
            f"""
            <tr>
              <td style="padding:16px 0;border-bottom:1px solid #e2e8f0;">
                <div style="font-size:12px;color:#64748b;margin-bottom:4px;">
                  <strong style="color:#0f172a;">#{idx} {name}</strong> · {fmt_num(c.get("subscribers", 0))} subs · {niche} · {country}
                  <span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:#fff7ed;color:#c2410c;font-weight:700;font-family:monospace;">
                    {c.get("outlierScore")}× Outlier
                  </span>
                </div>
                <div style="font-size:15px;font-weight:700;margin-bottom:4px;">
                  <a href="{vid_url}" style="color:#0f172a;text-decoration:none;">{title}</a>
                </div>
                <div style="font-size:12px;color:#475569;margin-bottom:6px;">
                  {fmt_num(c.get("breakoutViews", 0))} views (median {fmt_num(c.get("medianViews", 0))}) · {c.get("engagementRate", 0)}% engagement · {hook}
                </div>
                <div style="font-size:12px;">
                  Direct Email: {email_html} &nbsp;|&nbsp; <a href="{chan_url}" style="color:#0284c7;text-decoration:none;">Channel ↗</a>
                </div>
              </td>
            </tr>
            """
        )

    body = f"""<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr>
        <td align="center">
          <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
            <tr>
              <td>
                <div style="font-size:12px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:0.08em;">
                  BreakoutScout · Daily Free US Radar · {edition}
                </div>
                <h1 style="margin:8px 0 6px;font-size:22px;line-height:1.25;color:#0f172a;">
                  Today's Top 10 Unsigned Rising YouTube Creators
                </h1>
                <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#475569;">
                  All {snapshot.get("totalCreators", 0)} ranked channels and {snapshot.get("directEmailCount", 0)} verified public emails are live and 100% free to browse on
                  <a href="https://breakoutscout.vercel.app/" style="color:#0f172a;font-weight:600;">breakoutscout.vercel.app</a>.
                </p>
              </td>
            </tr>
            {"".join(rows_html)}
            <tr>
              <td style="padding-top:20px;text-align:center;">
                <a href="https://breakoutscout.vercel.app/" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#0f172a;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;">
                  Browse All {snapshot.get("totalCreators", 0)} Creators &amp; Download Full CSV →
                </a>
                <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;">
                  Sent automatically by BreakoutScout · 100% public YouTube Data API analytics · Reply to share feedback or unsubscribe anytime.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
"""
    return subject, body


def send_via_resend(subject: str, html_body: str) -> None:
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    from_email = os.environ.get("RESEND_FROM_EMAIL", "").strip()
    audience_id = os.environ.get("RESEND_AUDIENCE_ID", "").strip()
    if not (api_key and from_email and audience_id):
        print("Skipping send: RESEND_API_KEY / RESEND_FROM_EMAIL / RESEND_AUDIENCE_ID not fully set.")
        return

    # Fetch contacts in audience
    req = urllib.request.Request(
        f"https://api.resend.com/audiences/{audience_id}/contacts",
        headers={"Authorization": f"Bearer {api_key}"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        contacts = json.loads(resp.read().decode("utf-8")).get("data", [])

    active_emails = [c["email"] for c in contacts if not c.get("unsubscribed")]
    print(f"Found {len(active_emails)} active subscribers in Resend Audience.")
    sent, failed = 0, 0
    for idx, to_email in enumerate(active_emails):
        payload = json.dumps({
            "from": from_email,
            "to": [to_email],
            "subject": subject,
            "html": html_body,
        }).encode("utf-8")
        send_req = urllib.request.Request(
            "https://api.resend.com/emails",
            data=payload,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "User-Agent": "BreakoutScout/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(send_req, timeout=20) as r:
                sent += 1
                print(f"[{idx + 1}/{len(active_emails)}] Sent to {to_email}: HTTP {r.status}")
        except Exception as exc:
            failed += 1
            print(f"[{idx + 1}/{len(active_emails)}] Failed for {to_email}: {exc}", file=sys.stderr)
        # Respect Resend free-tier 2 req/sec rate limit
        if idx + 1 < len(active_emails):
            time.sleep(0.6)
    print(f"Batch complete: sent={sent}, failed={failed}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", action="store_true", help="Write HTML preview to data/digest_preview.html")
    parser.add_argument("--send", action="store_true", help="Send via Resend API if secrets are configured")
    args = parser.parse_args()

    snapshot = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    subject, html_body = build_digest_html(snapshot)
    print("Subject:", subject)

    if args.preview or not args.send:
        PREVIEW_PATH.write_text(html_body, encoding="utf-8")
        print(f"Wrote preview to {PREVIEW_PATH}")
    if args.send:
        send_via_resend(subject, html_body)
    return 0


if __name__ == "__main__":
    sys.exit(main())
