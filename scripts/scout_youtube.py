#!/usr/bin/env python3
"""
BreakoutScout — YouTube Data API v3 Rising Creator & Outlier Pipeline.
Finds 5k–85k subscriber rising creators with real breakout videos (high Outlier Score)
and detects unsigned/no-agency signals from public channel & video descriptions.
"""

import csv
import datetime as dt
import json
import math
import os
import re
import statistics
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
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

NICHES = {
    "Fitness & Running": [
        "hybrid athlete training vlog",
        "marathon prep running routine",
        "gym workout transformation honest",
    ],
    "Beauty & Skincare": [
        "skincare routine glass skin honest review",
        "sephora makeup haul try on",
        "dermatologist skincare routine morning",
    ],
    "AI & Tech Tools": [
        "claude code workflow tutorial",
        "ai productivity apps honest review",
        "solo developer saas build",
    ],
    "Fashion & Lifestyle": [
        "capsule wardrobe outfit ideas try on",
        "everyday carry desk setup minimal",
        "nyc apartment tour day in my life",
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
    r"underscorer?\b",
    r"talentx",
    r"studio71",
    r"gleamfutures",
    r"whalar\.com",
    r"digitalbrandarchitects",
    r"palette\.media",
    r"genflow\.com",
    r"outreachtalentgroup\.com",
    r"talentgroup",
]

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
PERSONAL_DOMAINS = {"gmail.com", "outlook.com", "icloud.com", "hotmail.com", "yahoo.com", "proton.me", "protonmail.com", "me.com"}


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


def detect_agency_and_email(text: str):
    lower = text.lower()
    emails = [
        e for e in EMAIL_RE.findall(text)
        if not e.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".svg"))
        and "example.com" not in e.lower()
    ]
    email = emails[0] if emails else None

    for pat in AGENCY_PATTERNS:
        if re.search(pat, lower):
            return "managed", email

    if email:
        domain = email.split("@", 1)[1].lower()
        if domain in PERSONAL_DOMAINS or "business" in lower or "collab" in lower or "inquir" in lower:
            return "unsigned_direct", email
        return "likely_unsigned", email

    return "likely_unsigned", None


def classify_hook(title: str) -> tuple[str, str]:
    t = title.lower()
    if any(k in t for k in ("i tried", "i tested", "for 30 days", "for 7 days", "days of", "challenge")):
        return "Experiment / Challenge", "First-person time-bound experiment hook that triggers curiosity gap."
    if any(k in t for k in ("stop ", "don't ", "mistake", "ruining", "never ", "why you")):
        return "Contrarian / Mistake", "Pattern-interrupt warning hook calling out a common audience mistake."
    if any(k in t for k in (" vs ", "honest review", "worth it", "ranked", "tier list", "best ")):
        return "Comparison / Verdict", "High-buyer-intent verdict format prized by DTC & SaaS sponsors."
    if any(k in t for k in ("routine", "day in", "morning", "vlog", "week in", "what i eat")):
        return "Aspirational Routine", "Parasocial routine/vlog format with strong organic product placement slots."
    if any(k in t for k in ("how i", "how to", "guide", "tutorial", "workflow", "setup")):
        return "Actionable Playbook", "Step-by-step utility hook driving saves, shares, and search longevity."
    return "High-Velocity Breakout", "Outperforming channel baseline views through sharp topic-market fit."


def main():
    since = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=35)).strftime("%Y-%m-%dT%H:%M:%SZ")
    channel_niche: dict[str, str] = {}

    print("=== Step 1: Searching recent active videos across 4 niches ===")
    for niche, queries in NICHES.items():
        found_before = len(channel_niche)
        for q in queries:
            try:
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
                for item in res.get("items", []):
                    cid = item["snippet"]["channelId"]
                    if cid not in channel_niche:
                        channel_niche[cid] = niche
            except Exception as e:
                print(f"  [warn] search '{q}' failed: {e}")
        print(f"  {niche}: +{len(channel_niche) - found_before} unique channels")

    all_cids = list(channel_niche.keys())
    print(f"Total unique candidate channels: {len(all_cids)} (quota used: {QUOTA_USED})")

    print("=== Step 2: Fetching channel stats & filtering to 5k–85k rising creators ===")
    qualifying = []
    for batch in chunked(all_cids, 50):
        res = yt_get(
            "channels",
            {
                "part": "snippet,statistics,contentDetails",
                "id": ",".join(batch),
            },
            cost=1,
        )
        for ch in res.get("items", []):
            stats = ch.get("statistics", {})
            if stats.get("hiddenSubscriberCount"):
                continue
            subs = int(stats.get("subscriberCount", 0))
            vcount = int(stats.get("videoCount", 0))
            if 5_000 <= subs <= 85_000 and vcount >= 8:
                uploads_id = (
                    ch.get("contentDetails", {})
                    .get("relatedPlaylists", {})
                    .get("uploads")
                )
                if not uploads_id:
                    continue
                snip = ch["snippet"]
                qualifying.append(
                    {
                        "channelId": ch["id"],
                        "title": snip.get("title", ""),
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

    print(f"Qualifying 5k–85k creators: {len(qualifying)} (quota used: {QUOTA_USED})")

    # Sort to get balanced representation across niches (up to 35 per niche = ~110 channels max)
    by_niche: dict[str, list] = {}
    for q in qualifying:
        by_niche.setdefault(q["niche"], []).append(q)
    selected = []
    for niche, lst in by_niche.items():
        selected.extend(lst[:30])

    print(f"=== Step 3: Pulling last 12 uploads for {len(selected)} rising creators (parallel) ===")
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

    with ThreadPoolExecutor(max_workers=8) as ex:
        futs = [ex.submit(fetch_uploads, ch) for ch in selected]
        for fut in as_completed(futs):
            try:
                cid, vids = fut.result()
                if len(vids) >= 4:
                    chan_vids[cid] = vids
                    all_vids.extend(vids)
            except Exception as e:
                print(f"  [warn] playlist fetch failed: {e}")

    print(f"=== Step 4: Batch-fetching stats for {len(all_vids)} videos ===")
    vid_map: dict[str, dict] = {}
    for batch in chunked(list(dict.fromkeys(all_vids)), 50):
        res = yt_get(
            "videos",
            {
                "part": "snippet,statistics",
                "id": ",".join(batch),
            },
            cost=1,
        )
        for v in res.get("items", []):
            st = v.get("statistics", {})
            sn = v.get("snippet", {})
            vid_map[v["id"]] = {
                "id": v["id"],
                "title": sn.get("title", ""),
                "description": sn.get("description", ""),
                "publishedAt": sn.get("publishedAt", ""),
                "thumbnail": (
                    sn.get("thumbnails", {}).get("high", {}).get("url")
                    or sn.get("thumbnails", {}).get("medium", {}).get("url")
                    or ""
                ),
                "views": int(st.get("viewCount", 0)),
                "likes": int(st.get("likeCount", 0)),
                "comments": int(st.get("commentCount", 0)),
            }

    print("=== Step 5: Computing Outlier Scores, Unsigned Signals & Hook Archetypes ===")
    records = []
    for ch in selected:
        vids = [vid_map[vid] for vid in chan_vids.get(ch["channelId"], []) if vid in vid_map]
        if len(vids) < 4:
            continue

        views_list = [v["views"] for v in vids if v["views"] > 0]
        if len(views_list) < 4:
            continue

        top_vid = max(vids, key=lambda x: x["views"])
        # Compute baseline median excluding the #1 outlier itself so the multiple reflects true lift
        other_views = sorted([v["views"] for v in vids if v["id"] != top_vid["id"]])
        median_views = int(statistics.median(other_views)) if other_views else 1
        outlier_score = round(top_vid["views"] / max(median_views, 100), 1)

        if top_vid["views"] < 6_000 or outlier_score < 2.0:
            continue

        eng_rate = round(
            ((top_vid["likes"] + top_vid["comments"]) / max(top_vid["views"], 1)) * 100,
            2,
        )
        views_to_subs = round(top_vid["views"] / max(ch["subscribers"], 1), 2)

        combined_text = ch["description"] + "\n" + "\n".join(v["description"][:400] for v in vids[:3])
        agency_status, public_email = detect_agency_and_email(combined_text)
        hook_archetype, hook_insight = classify_hook(top_vid["title"])

        handle = ch["customUrl"] if ch["customUrl"] else f"@{ch['channelId'][:10]}"
        channel_url = (
            f"https://www.youtube.com/{ch['customUrl']}"
            if ch["customUrl"]
            else f"https://www.youtube.com/channel/{ch['channelId']}"
        )

        # Composite scout rank prioritizing unsigned + high outlier + real engagement
        unsigned_boost = 1.35 if agency_status == "unsigned_direct" else (1.15 if agency_status == "likely_unsigned" else 0.75)
        scout_score = round(min(99, (math.log10(max(outlier_score, 1.1)) * 38 + min(views_to_subs, 8) * 5 + min(eng_rate, 8) * 3) * unsigned_boost), 1)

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
                },
                "hookArchetype": hook_archetype,
                "hookInsight": hook_insight,
            }
        )

    records.sort(key=lambda r: (r["agencyStatus"] != "managed", r["outlierScore"], r["breakoutViews"]), reverse=True)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    snapshot = {
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "source": "YouTube Data API v3 (Live Public Snapshot)",
        "quotaUsed": QUOTA_USED,
        "totalCreators": len(records),
        "unsignedCount": sum(1 for r in records if r["agencyStatus"] != "managed"),
        "directEmailCount": sum(1 for r in records if r["publicEmail"]),
        "maxOutlier": max((r["outlierScore"] for r in records), default=0),
        "niches": list(NICHES.keys()),
        "creators": records,
    }

    json_path = DATA_DIR / "creators_snapshot.json"
    json_path.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False))

    csv_path = DATA_DIR / "creators_snapshot.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow([
            "Name", "Handle", "Niche", "Country", "Subscribers", "Median Views",
            "Breakout Views", "Outlier Score", "Views/Subs", "Engagement %",
            "Agency Status", "Public Email", "Breakout Video Title", "Hook Archetype",
            "Channel URL", "Video URL"
        ])
        for r in records:
            w.writerow([
                r["name"], r["handle"], r["niche"], r["country"], r["subscribers"],
                r["medianViews"], r["breakoutViews"], f"{r['outlierScore']}x",
                f"{r['viewsToSubs']}x", f"{r['engagementRate']}%",
                r["agencyStatus"], r["publicEmail"] or "", r["breakoutVideo"]["title"],
                r["hookArchetype"], r["channelUrl"], r["breakoutVideo"]["url"]
            ])

    print(f"\nDONE! Saved {len(records)} REAL rising creators to {json_path}")
    print(f"  Unsigned: {snapshot['unsignedCount']} | Direct Emails: {snapshot['directEmailCount']} | Max Outlier: {snapshot['maxOutlier']}x | Quota Used: {QUOTA_USED}/10000")
    print("\nTop 8 Sample Creators:")
    for r in records[:8]:
        print(f"  [{r['niche']}] {r['name']} ({r['subscribers']:,} subs) | {r['outlierScore']}x outlier ({r['breakoutViews']:,} vs {r['medianViews']:,} med) | {r['agencyStatus']} | email={r['publicEmail']} | '{r['breakoutVideo']['title'][:60]}'")


if __name__ == "__main__":
    main()
