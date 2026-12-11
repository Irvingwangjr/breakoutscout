#!/usr/bin/env python3
"""
BreakoutScout — Daily Top 100 Rising Creator & Viral Outlier Pipeline.
Scans 8 high-demand niches via YouTube Data API v3, computes true Outlier Scores,
captures each creator's last 10–12 upload views for sparkline charts, detects
unsigned/no-agency signals, and saves Today's Top 100 snapshot (JSON + CSV).
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
import datetime as dt
import json
import math
import os
import re
import statistics
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT / ".env.local"
DATA_DIR = ROOT / "data"


def load_env_key() -> str:
    if os.environ.get("YOUTUBE_API_KEY"):
        return os.environ["YOUTUBE_API_KEY"].strip()
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text().splitlines():
            if line.startswith("YOUTUBE_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise RuntimeError("YOUTUBE_API_KEY not found in environment or .env.local")


API_KEY = load_env_key()
QUOTA_USED = 0

# 8 high-velocity niches × 3 focused queries = 24 searches (~2,400 units, <25% of daily free quota)
NICHES = {
    "AI & Tech Tools": [
        "claude code cursor workflow tutorial",
        "ai apps productivity honest review",
        "macbook setup tech desk tour",
    ],
    "Beauty & Skincare": [
        "korean skincare routine honest review",
        "sephora makeup haul try on",
        "clean girl makeup routine tutorial",
    ],
    "Fitness & Running": [
        "hybrid athlete marathon training vlog",
        "gym workout split science based",
        "pilates running glow up routine",
    ],
    "Fashion & Try-On": [
        "capsule wardrobe outfit ideas styling",
        "uniqlo zara haul try on review",
        "everyday outfits fall winter lookbook",
    ],
    "Home & Desk Setup": [
        "minimalist desk setup tour 2026",
        "small apartment makeover tour ikea",
        "cozy home organization amazon finds",
    ],
    "Food & Cooking": [
        "high protein meal prep easy recipes",
        "weeknight dinner recipes 15 minutes",
        "coffee espresso bar setup at home",
    ],
    "Personal Finance": [
        "investing for beginners index funds",
        "budgeting paycheck routine realistic",
        "side hustle income breakdown honest",
    ],
    "Indie Dev & SaaS": [
        "indie hacker micro saas build in public",
        "ios app development swiftui launch",
        "solo founder revenue breakdown saas",
    ],
}

AGENCY_PATTERNS = [
    r"\bmgmt@",
    r"\bmanagement@",
    r"\btalent@",
    r"represented\s+by",
    r"managed\s+by",
    r"talent\s+agency",
    r"night\.co\b",
    r"viralnation\.com",
    r"unitedtalent\.com",
    r"wmeagency\.com",
    r"caa\.com",
    r"select\.co\b",
    r"talentx",
    r"studio71",
    r"gleamfutures",
    r"whalar\.com",
    r"digitalbrandarchitects",
    r"palette\.media",
    r"genflow\.com",
    r"outreachtalentgroup\.com",
    r"talentgroup",
    r"standard\.tv",
    r"nebula\.tv",
]

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
PERSONAL_DOMAINS = {
    "gmail.com",
    "outlook.com",
    "icloud.com",
    "hotmail.com",
    "yahoo.com",
    "proton.me",
    "protonmail.com",
    "me.com",
}
NON_LATIN_RE = re.compile(r"[\u0900-\u0D7F\u0600-\u06FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF\u0400-\u04FF]")
CORPORATE_AD_RE = re.compile(
    r"\b(mutual\s+fund|bank\b|insurance|asset\s+management|pvt\.?\s*ltd|llc\b|inc\.|corp\.|securities|amc\b|wealth\s+management)\b",
    re.IGNORECASE,
)
ISO_DUR_RE = re.compile(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?")


def parse_duration_seconds(iso: str) -> int:
    m = ISO_DUR_RE.match(iso or "")
    if not m:
        return 0
    h = int(m.group(1) or 0)
    mins = int(m.group(2) or 0)
    secs = int(m.group(3) or 0)
    return h * 3600 + mins * 60 + secs


def yt_get(endpoint: str, params: dict, cost: int = 1) -> dict:
    global QUOTA_USED
    params = dict(params)
    params["key"] = API_KEY
    qs = urllib.parse.urlencode(params)
    url = f"https://www.googleapis.com/youtube/v3/{endpoint}?{qs}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        QUOTA_USED += cost
        return json.loads(resp.read().decode("utf-8"))


def chunked(seq, size):
    for i in range(0, len(seq), size):
        yield seq[i : i + size]


def detect_agency_and_email(text: str, channel_name: str = "", handle: str = ""):
    lower = text.lower()
    emails = [
        e
        for e in EMAIL_RE.findall(text)
        if not e.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".svg"))
        and "example.com" not in e.lower()
        and "noreply" not in e.lower()
    ]
    email = emails[0] if emails else None

    for pat in AGENCY_PATTERNS:
        if re.search(pat, lower):
            return "managed", email

    if email:
        domain = email.split("@", 1)[1].lower()
        if domain in PERSONAL_DOMAINS:
            return "unsigned_direct", email
        # Check if custom domain belongs to the creator themselves (e.g. evan@evanburger.com)
        domain_root = re.sub(r"[^a-z0-9]", "", domain.split(".")[0])
        name_slug = re.sub(r"[^a-z0-9]", "", (channel_name + " " + handle).lower())
        if len(domain_root) >= 4 and (domain_root in name_slug or (len(name_slug) >= 4 and name_slug[:6] in domain_root)):
            return "unsigned_direct", email
        # Any other third-party corporate domain (e.g. team-hyphen.com, genflow.com) -> managed / agency
        return "managed", email

    return "likely_unsigned", None


def classify_hook(title: str, outlier: float, niche: str) -> tuple[str, str]:
    t = title.lower()
    if any(k in t for k in ("i tried", "i tested", "for 30 days", "for 7 days", "days of", "challenge", "i switched", "i quit")):
        return (
            "Experiment / Switch",
            f"First-person test/switch narrative driving {outlier}x baseline views—strong organic slot for {niche} sponsors.",
        )
    if any(k in t for k in ("stop ", "don't ", "mistake", "ruining", "never ", "why you", "truth about", "nobody tells")):
        return (
            "Contrarian / Warning",
            f"Pattern-interrupt mistake callout hitting {outlier}x channel median—captures high watch-time retention.",
        )
    if any(k in t for k in (" vs ", "honest review", "worth it", "ranked", "tier list", "best ", "under $", "haul")):
        return (
            "Buyer Verdict / Haul",
            f"High-purchase-intent verdict/haul format ({outlier}x lift)—prime affiliate & DTC sponsorship vehicle.",
        )
    if any(k in t for k in ("routine", "day in", "morning", "vlog", "week in", "what i eat", "tour", "makeover")):
        return (
            "Routine / Tour",
            f"Aspirational lifestyle/routine format ({outlier}x median) with natural mid-roll product placement.",
        )
    if any(k in t for k in ("how i", "how to", "guide", "tutorial", "workflow", "setup", "tips", "habits")):
        return (
            "Actionable Playbook",
            f"High-save utility playbook outperforming typical uploads by {outlier}x with evergreen search tailwinds.",
        )
    return (
        "Breakout Topic Hit",
        f"Topic-market fit breakout achieving {outlier}x channel median views in {niche}.",
    )


def main():
    t0 = time.time()
    since = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=30)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )
    channel_niche: dict[str, str] = {}

    print("=== Step 1: Searching recent videos across 8 niches (parallel) ===")
    search_jobs = [(niche, q) for niche, queries in NICHES.items() for q in queries]

    def run_search(job):
        niche, q = job
        res = yt_get(
            "search",
            {
                "part": "snippet",
                "type": "video",
                "q": q,
                "publishedAfter": since,
                "relevanceLanguage": "en",
                "order": "viewCount",
                "maxResults": 35,
            },
            cost=100,
        )
        return niche, [it["snippet"]["channelId"] for it in res.get("items", [])]

    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(run_search, job) for job in search_jobs]
        for fut in as_completed(futs):
            try:
                niche, cids = fut.result()
                for cid in cids:
                    if cid not in channel_niche:
                        channel_niche[cid] = niche
            except Exception as e:
                print(f"  [warn] search failed: {e}")

    all_cids = list(channel_niche.keys())
    print(f"Total unique candidate channels: {len(all_cids)} (quota used: {QUOTA_USED})")

    print("=== Step 2: Filtering to 3k–120k rising creators ===")
    qualifying = []
    for batch in chunked(all_cids, 50):
        res = yt_get(
            "channels",
            {"part": "snippet,statistics,contentDetails", "id": ",".join(batch)},
            cost=1,
        )
        for ch in res.get("items", []):
            stats = ch.get("statistics", {})
            if stats.get("hiddenSubscriberCount"):
                continue
            subs = int(stats.get("subscriberCount", 0))
            vcount = int(stats.get("videoCount", 0))
            if 3_000 <= subs <= 120_000 and vcount >= 6:
                uploads_id = (
                    ch.get("contentDetails", {})
                    .get("relatedPlaylists", {})
                    .get("uploads")
                )
                if not uploads_id:
                    continue
                snip = ch["snippet"]
                title = snip.get("title", "")
                if NON_LATIN_RE.search(title) or CORPORATE_AD_RE.search(title):
                    continue
                qualifying.append(
                    {
                        "channelId": ch["id"],
                        "title": title,
                        "customUrl": snip.get("customUrl", ""),
                        "description": snip.get("description", ""),
                        "country": snip.get("country", "Global"),
                        "avatar": (
                            snip.get("thumbnails", {}).get("medium", {}).get("url")
                            or snip.get("thumbnails", {}).get("default", {}).get("url")
                            or ""
                        ),
                        "subscribers": subs,
                        "videoCount": vcount,
                        "totalViews": int(stats.get("viewCount", 0)),
                        "uploadsPlaylist": uploads_id,
                        "niche": channel_niche[ch["id"]],
                    }
                )

    print(f"Qualifying 3k–120k creators: {len(qualifying)} (quota used: {QUOTA_USED})")

    # Keep up to 24 per niche (~180 channels max) for rich balanced Top 100
    by_niche: dict[str, list] = {}
    for q in qualifying:
        by_niche.setdefault(q["niche"], []).append(q)
    selected = []
    for lst in by_niche.values():
        selected.extend(lst[:24])

    print(f"=== Step 3: Fetching last 12 uploads for {len(selected)} creators (parallel) ===")
    chan_vids: dict[str, list[str]] = {}
    all_vids = []

    def fetch_uploads(ch):
        pl = yt_get(
            "playlistItems",
            {
                "part": "contentDetails",
                "playlistId": ch["uploadsPlaylist"],
                "maxResults": 12,
            },
            cost=1,
        )
        vids = [
            it["contentDetails"]["videoId"]
            for it in pl.get("items", [])
            if it.get("contentDetails", {}).get("videoId")
        ]
        return ch["channelId"], vids

    with ThreadPoolExecutor(max_workers=10) as ex:
        futs = [ex.submit(fetch_uploads, ch) for ch in selected]
        for fut in as_completed(futs):
            try:
                cid, vids = fut.result()
                if len(vids) >= 4:
                    chan_vids[cid] = vids
                    all_vids.extend(vids)
            except Exception as e:
                print(f"  [warn] playlist failed: {e}")

    print(f"=== Step 4: Batch-fetching stats & durations for {len(all_vids)} videos ===")
    vid_map: dict[str, dict] = {}
    unique_vids = list(dict.fromkeys(all_vids))

    def fetch_vid_batch(batch):
        return yt_get(
            "videos",
            {"part": "snippet,statistics,contentDetails", "id": ",".join(batch)},
            cost=1,
        )

    with ThreadPoolExecutor(max_workers=8) as ex:
        futs = [ex.submit(fetch_vid_batch, b) for b in chunked(unique_vids, 50)]
        for fut in as_completed(futs):
            try:
                res = fut.result()
                for v in res.get("items", []):
                    st = v.get("statistics", {})
                    sn = v.get("snippet", {})
                    cd = v.get("contentDetails", {})
                    dur_sec = parse_duration_seconds(cd.get("duration", ""))
                    title = sn.get("title", "")
                    is_short = (0 < dur_sec <= 65) or ("#short" in title.lower())
                    vid_map[v["id"]] = {
                        "id": v["id"],
                        "title": title,
                        "description": sn.get("description", ""),
                        "publishedAt": sn.get("publishedAt", ""),
                        "thumbnail": (
                            sn.get("thumbnails", {}).get("high", {}).get("url")
                            or sn.get("thumbnails", {}).get("medium", {}).get("url")
                            or ""
                        ),
                        "durationSec": dur_sec,
                        "isShort": is_short,
                        "views": int(st.get("viewCount", 0)),
                        "likes": int(st.get("likeCount", 0)),
                        "comments": int(st.get("commentCount", 0)),
                    }
            except Exception as e:
                print(f"  [warn] videos batch failed: {e}")

    print("=== Step 5: Scoring & Building Daily Top 100 ===")
    records = []
    TIER1 = {"US", "GB", "CA", "AU", "NZ", "DE", "FR", "NL", "SE", "IE", "CH", "CZ", "SG", "Global"}

    for ch in selected:
        vids = [vid_map[vid] for vid in chan_vids.get(ch["channelId"], []) if vid in vid_map]
        vids = [v for v in vids if v["views"] > 0]
        if len(vids) < 4:
            continue

        top_vid = max(vids, key=lambda x: x["views"])
        if NON_LATIN_RE.search(top_vid["title"]):
            continue
        if any(tok in top_vid["title"].lower() for tok in ("#tamil", "ternyata", "tertulia", "mujhe")):
            continue

        # Compute baseline median using same-format videos (Shorts vs Long-Form) when >=3 exist
        same_fmt_other = sorted([v["views"] for v in vids if v["id"] != top_vid["id"] and v["isShort"] == top_vid["isShort"]])
        other_views = same_fmt_other if len(same_fmt_other) >= 3 else sorted([v["views"] for v in vids if v["id"] != top_vid["id"]])
        median_views = int(statistics.median(other_views)) if other_views else 300
        # Drop paid-ad brand channels (<0.2% engagement) & ultra-low-median (<300) noise so outlier math is 100% exact
        if top_vid["views"] < 4_500 or median_views < 300:
            continue

        outlier_score = round(top_vid["views"] / median_views, 1)
        if outlier_score < 1.8:
            continue

        eng_rate = round(
            ((top_vid["likes"] + top_vid["comments"]) / max(top_vid["views"], 1)) * 100,
            2,
        )
        if eng_rate < 0.2:
            continue
        views_to_subs = round(top_vid["views"] / max(ch["subscribers"], 1), 2)

        combined_text = (
            ch["description"] + "\n" + "\n".join(v["description"][:400] for v in vids[:3])
        )
        agency_status, public_email = detect_agency_and_email(
            combined_text, ch["title"], ch.get("customUrl", "")
        )
        hook_archetype, hook_insight = classify_hook(
            top_vid["title"], outlier_score, ch["niche"]
        )

        handle = ch["customUrl"] if ch["customUrl"] else f"@{ch['channelId'][:10]}"
        channel_url = (
            f"https://www.youtube.com/{ch['customUrl']}"
            if ch["customUrl"]
            else f"https://www.youtube.com/channel/{ch['channelId']}"
        )

        # Chronological recent video history (oldest -> newest) for 12-bar sparkline chart
        recent_history = [
            {
                "id": v["id"],
                "title": v["title"],
                "views": v["views"],
                "publishedAt": v["publishedAt"][:10],
                "isShort": v["isShort"],
                "isBreakout": v["id"] == top_vid["id"],
            }
            for v in reversed(vids[:12])
        ]

        unsigned_boost = 1.25 if agency_status != "managed" else 0.75
        tier_boost = 1.15 if ch["country"] in TIER1 else 0.9
        scout_score = round(
            min(
                99.5,
                (
                    math.log10(max(outlier_score, 1.1)) * 42
                    + min(views_to_subs, 10) * 4.5
                    + min(eng_rate, 8) * 2.8
                )
                * unsigned_boost
                * tier_boost,
            ),
            1,
        )

        records.append(
            {
                "id": ch["channelId"],
                "name": ch["title"],
                "handle": handle,
                "channelUrl": channel_url,
                "avatar": ch["avatar"],
                "niche": ch["niche"],
                "country": ch["country"] or "Global",
                "platform": "YouTube",
                "format": "Shorts" if top_vid["isShort"] else "Long-Form",
                "subscribers": ch["subscribers"],
                "medianViews": median_views,
                "breakoutViews": top_vid["views"],
                "outlierScore": outlier_score,
                "viewsToSubs": views_to_subs,
                "engagementRate": eng_rate,
                "agencyStatus": agency_status,
                "publicEmail": public_email,
                "scoutScore": scout_score,
                "breakoutVideo": {
                    "id": top_vid["id"],
                    "title": top_vid["title"],
                    "url": f"https://www.youtube.com/watch?v={top_vid['id']}",
                    "thumbnail": top_vid["thumbnail"],
                    "publishedAt": top_vid["publishedAt"][:10],
                    "views": top_vid["views"],
                    "likes": top_vid["likes"],
                    "comments": top_vid["comments"],
                    "durationSec": top_vid["durationSec"],
                    "isShort": top_vid["isShort"],
                },
                "recentHistory": recent_history,
                "hookArchetype": hook_archetype,
                "hookInsight": hook_insight,
            }
        )

    # Sort strictly by pure Outlier Score descending so #1 always equals maxOutlier (zero confusing jumps)
    records.sort(
        key=lambda r: (
            r["outlierScore"],
            r["breakoutViews"],
        ),
        reverse=True,
    )
    top_100 = records[:100]
    for idx, rec in enumerate(top_100, start=1):
        rec["rank"] = idx

    # Compute Daily Hook Formula leaderboard
    hook_buckets: dict[str, list[float]] = {}
    for r in top_100:
        hook_buckets.setdefault(r["hookArchetype"], []).append(r["outlierScore"])
    hook_trends = sorted(
        [
            {
                "archetype": k,
                "count": len(v),
                "avgOutlier": round(sum(v) / len(v), 1),
                "maxOutlier": round(max(v), 1),
            }
            for k, v in hook_buckets.items()
        ],
        key=lambda x: (x["count"], x["avgOutlier"]),
        reverse=True,
    )

    today_str = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    history_dir = DATA_DIR / "history"
    history_dir.mkdir(parents=True, exist_ok=True)

    # Compare with most recent prior history file (if any) to compute 24h delta & NEW badge
    prev_map = {}
    prior_files = sorted(p for p in history_dir.glob("*.json") if p.stem < today_str)
    if prior_files:
        try:
            prev_snap = json.loads(prior_files[-1].read_text())
            prev_map = {c["id"]: c for c in prev_snap.get("creators", [])}
        except Exception:
            prev_map = {}

    for rec in top_100:
        prev = prev_map.get(rec["id"])
        rec["isNewToday"] = prev is None if prev_map else True
        rec["subsDelta"] = (rec["subscribers"] - prev["subscribers"]) if prev else None

    duration_sec = round(time.time() - t0, 1)
    snapshot = {
        "editionDate": today_str,
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "source": "YouTube Data API v3 · Daily Automated Radar",
        "quotaUsed": QUOTA_USED,
        "durationSec": duration_sec,
        "totalCreators": len(top_100),
        "unsignedCount": sum(1 for r in top_100 if r["agencyStatus"] != "managed"),
        "directEmailCount": sum(1 for r in top_100 if r["publicEmail"]),
        "shortsCount": sum(1 for r in top_100 if r["format"] == "Shorts"),
        "maxOutlier": max((r["outlierScore"] for r in top_100), default=0),
        "niches": list(NICHES.keys()),
        "hookTrends": hook_trends,
        "creators": top_100,
    }

    json_path = DATA_DIR / "creators_snapshot.json"
    json_path.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False))
    (history_dir / f"{today_str}.json").write_text(json.dumps(snapshot, indent=2, ensure_ascii=False))

    # Maintain cumulative ever-growing Programmatic SEO archive (creators_archive.json)
    archive_path = DATA_DIR / "creators_archive.json"
    archive_by_id: dict[str, dict] = {}
    if archive_path.exists():
        try:
            old_arc = json.loads(archive_path.read_text(encoding="utf-8"))
            for item in old_arc.get("creators", []):
                if item.get("id"):
                    archive_by_id[item["id"]] = item
        except Exception:
            pass
    for rec in top_100:
        prev_arc = archive_by_id.get(rec["id"])
        merged_rec = dict(rec)
        merged_rec["firstSeenDate"] = (prev_arc or {}).get("firstSeenDate") or today_str
        merged_rec["lastSeenDate"] = today_str
        archive_by_id[rec["id"]] = merged_rec
    archive_list = sorted(
        archive_by_id.values(),
        key=lambda r: (float(r.get("outlierScore", 0)), int(r.get("breakoutViews", 0))),
        reverse=True,
    )
    archive_payload = {
        "updatedAt": snapshot["generatedAt"],
        "editionDate": today_str,
        "totalArchived": len(archive_list),
        "creators": archive_list,
    }
    archive_path.write_text(json.dumps(archive_payload, indent=2, ensure_ascii=False))

    metrics = {
        "status": "ok",
        "editionDate": today_str,
        "lastRunAt": snapshot["generatedAt"],
        "durationSec": duration_sec,
        "quotaUsed": QUOTA_USED,
        "quotaLimit": 10000,
        "candidateChannels": len(all_cids),
        "qualifyingChannels": len(qualifying),
        "videosAnalyzed": len(vid_map),
        "creatorsPublished": len(top_100),
        "unsignedCount": snapshot["unsignedCount"],
        "directEmailCount": snapshot["directEmailCount"],
    }
    (DATA_DIR / "pipeline_metrics.json").write_text(json.dumps(metrics, indent=2))

    csv_path = DATA_DIR / "creators_snapshot.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(
            [
                "Rank", "Name", "Handle", "Niche", "Format", "Country", "Subscribers",
                "Median Views", "Breakout Views", "Outlier Score", "Views/Subs",
                "Engagement %", "Agency Status", "Public Email", "Breakout Video Title",
                "Hook Archetype", "Channel URL", "Video URL",
            ]
        )
        for r in top_100:
            w.writerow(
                [
                    r["rank"], r["name"], r["handle"], r["niche"], r["format"],
                    r["country"], r["subscribers"], r["medianViews"], r["breakoutViews"],
                    f"{r['outlierScore']}x", f"{r['viewsToSubs']}x", f"{r['engagementRate']}%",
                    r["agencyStatus"], r["publicEmail"] or "", r["breakoutVideo"]["title"],
                    r["hookArchetype"], r["channelUrl"], r["breakoutVideo"]["url"],
                ]
            )

    print(
        f"\nDONE! Daily Top {len(top_100)} ({today_str}) saved -> {json_path}\n"
        f"  Unsigned: {snapshot['unsignedCount']} | Emails: {snapshot['directEmailCount']} | Shorts: {snapshot['shortsCount']} | Max Outlier: {snapshot['maxOutlier']}x | Quota: {QUOTA_USED}/10000"
    )
    print("\nTop 8 Today:")
    for r in top_100[:8]:
        print(
            f"  #{r['rank']:02d} [{r['niche']} · {r['format']}] {r['name']} ({r['country']}, {r['subscribers']:,}) | {r['outlierScore']}x ({r['breakoutViews']:,}/{r['medianViews']:,}) | {r['agencyStatus']} | {r['publicEmail']}"
        )


if __name__ == "__main__":
    main()
