#!/usr/bin/env python3
"""
BreakoutScout — Bilibili Public Dark-Horse Creator Radar.
Uses Bilibili's unauthenticated public Popular & Weekly Series APIs + public UP card API
to spot rising 3k–180k follower UP主 achieving high views-to-follower breakouts (>= 3x).
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
import datetime as dt
import json
import re
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Referer": "https://www.bilibili.com/",
    "Accept": "application/json",
}

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
PERSONAL_DOMAINS = {"qq.com", "163.com", "126.com", "foxmail.com", "gmail.com", "outlook.com", "icloud.com", "sina.com", "yeah.net"}
AGENCY_KEYWORDS = ("mcn", "商务请加", "商务合作v", "机构", "经纪", "传媒", "文化传媒", "studio", "agency", "mgmt@")

NICHE_MAP = {
    "科技": "AI & 科技数码",
    "数码": "AI & 科技数码",
    "计算机技术": "AI & 科技数码",
    "软件应用": "AI & 科技数码",
    "极客DIY": "AI & 科技数码",
    "人工智能": "AI & 科技数码",
    "知识": "知识 & 财经商业",
    "科学科普": "知识 & 财经商业",
    "社科·法律·心理": "知识 & 财经商业",
    "人文历史": "知识 & 财经商业",
    "财经商业": "知识 & 财经商业",
    "野生技术协会": "AI & 科技数码",
    "美食": "美食 & 生活日常",
    "美食制作": "美食 & 生活日常",
    "美食侦探": "美食 & 生活日常",
    "美食测评": "美食 & 生活日常",
    "生活": "美食 & 生活日常",
    "日常": "美食 & 生活日常",
    "搞笑": "美食 & 生活日常",
    "出行": "美食 & 生活日常",
    "家居房产": "家居 & 效率",
    "运动": "运动健身",
    "健身": "运动健身",
    "时尚": "时尚美妆",
    "美妆护肤": "时尚美妆",
    "穿搭": "时尚美妆",
    "单机游戏": "游戏 & 二次元",
    "电子竞技": "游戏 & 二次元",
    "手机游戏": "游戏 & 二次元",
    "网络游戏": "游戏 & 二次元",
    "影视杂谈": "影视 & 泛娱乐",
    "动画": "游戏 & 二次元",
}


def bili_get(url: str) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=12) as resp:
        return json.loads(resp.read().decode("utf-8"))


def map_niche(tname: str) -> str:
    if not tname:
        return "综合热门"
    for k, v in NICHE_MAP.items():
        if k in tname:
            return v
    return tname


def detect_bili_agency(sign: str, desc: str):
    text = f"{sign}\n{desc}"
    emails = [
        e for e in EMAIL_RE.findall(text)
        if not e.lower().endswith((".png", ".jpg", ".webp"))
    ]
    email = emails[0] if emails else None
    lower = text.lower()
    if any(k in lower for k in AGENCY_KEYWORDS):
        return "managed", email
    if email:
        dom = email.split("@", 1)[1].lower()
        if dom in PERSONAL_DOMAINS:
            return "unsigned_direct", email
        return "managed", email
    return "likely_unsigned", None


def classify_bili_hook(title: str, ratio: float, tname: str) -> tuple[str, str]:
    if any(k in title for k in ("测评", "实测", "横评", "对比", "值得买", "避坑", "拆解")):
        return "硬核测评 / 避坑", f"高决策意图测评选题，在「{tname}」分区跑出 {ratio}× 粉播比，天然契合品牌带货与商单植入。"
    if any(k in title for k in ("合集", "全流程", "保姆级", "教程", "攻略", "从0", "一文", "一口气")):
        return "干货合集 / 教程", f"高收藏复看型干货内容，撬动 {ratio}× 粉丝量级播放，长尾搜索与推荐流量极强。"
    if any(k in title for k in ("挑战", "尝试", "体验", "花", "天", "万", "元")):
        return "挑战 / 真实体验", f"强反差/成本数字钩子拉高点击率，跑出 {ratio}× 破圈播放。"
    if any(k in title for k in ("为什么", "真相", "居然", "千万别", "不要", "揭秘")):
        return "反常识 / 悬念钩子", f"强悬念与痛点反问标题，触发算法高完播与评论讨论（{ratio}× 粉播比）。"
    return "高热破圈爆款", f"在「{tname}」分区以小博大跑出 {ratio}× 粉播比，具备强爆发潜力。"


def main():
    t0 = time.time()
    raw_items: dict[str, dict] = {}

    print("=== Step 1: Fetching Bilibili Public Popular + Latest Weekly Series ===")
    # Fetch 5 pages of Popular (50 × 5 = 250 trending videos)
    for pn in range(1, 6):
        try:
            res = bili_get(f"https://api.bilibili.com/x/web-interface/popular?ps=50&pn={pn}")
            if res.get("code") == 0:
                for it in res.get("data", {}).get("list", []):
                    bvid = it.get("bvid")
                    if bvid and bvid not in raw_items:
                        raw_items[bvid] = it
        except Exception as e:
            print(f"  [warn] popular pn={pn}: {e}")

    # Also fetch latest 2 Weekly Series ("每周必看") for high-quality breakout creators
    try:
        ser = bili_get("https://api.bilibili.com/x/web-interface/popular/series/list")
        if ser.get("code") == 0:
            nums = [s["number"] for s in ser.get("data", {}).get("list", [])[:2]]
            for num in nums:
                try:
                    wres = bili_get(f"https://api.bilibili.com/x/web-interface/popular/series/one?number={num}")
                    if wres.get("code") == 0:
                        for it in wres.get("data", {}).get("list", []):
                            bvid = it.get("bvid")
                            if bvid and bvid not in raw_items:
                                raw_items[bvid] = it
                except Exception as e:
                    print(f"  [warn] weekly #{num}: {e}")
    except Exception as e:
        print(f"  [warn] weekly list: {e}")

    print(f"Collected {len(raw_items)} unique Bilibili trending videos")

    # Group best video per UP主 (deduplicate by mid)
    best_by_mid: dict[int, dict] = {}
    for it in raw_items.values():
        mid = it.get("owner", {}).get("mid")
        if not mid:
            continue
        views = it.get("stat", {}).get("view", 0)
        if mid not in best_by_mid or views > best_by_mid[mid].get("stat", {}).get("view", 0):
            best_by_mid[mid] = it

    mids = list(best_by_mid.keys())
    print(f"=== Step 2: Fetching public creator cards for {len(mids)} UP主 (gentle parallel) ===")
    cards: dict[int, dict] = {}

    def fetch_card(mid: int):
        res = bili_get(f"https://api.bilibili.com/x/web-interface/card?mid={mid}")
        if res.get("code") == 0:
            return mid, res.get("data", {})
        return mid, None

    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(fetch_card, m) for m in mids]
        for fut in as_completed(futs):
            try:
                mid, data = fut.result()
                if data:
                    cards[mid] = data
            except Exception:
                pass

    print(f"Fetched {len(cards)} Bilibili UP cards")

    records = []
    for mid, it in best_by_mid.items():
        card_data = cards.get(mid)
        if not card_data:
            continue
        follower = int(card_data.get("follower", 0))
        # Target rising/mid-tail dark-horse UP主: 2k – 200k followers
        if not (2_000 <= follower <= 200_000):
            continue

        stat = it.get("stat", {})
        views = int(stat.get("view", 0))
        likes = int(stat.get("like", 0))
        coins = int(stat.get("coin", 0))
        favs = int(stat.get("favorite", 0))
        replies = int(stat.get("reply", 0))

        ratio = round(views / max(follower, 500), 1)
        if ratio < 2.5 or views < 30_000:
            continue

        eng_rate = round(((likes + coins + favs + replies) / max(views, 1)) * 100, 2)
        sign = card_data.get("card", {}).get("sign", "") or ""
        desc = it.get("desc", "") or ""
        agency_status, public_email = detect_bili_agency(sign, desc)

        tname = it.get("tname", "综合")
        niche = map_niche(tname)
        title = it.get("title", "")
        hook_archetype, hook_insight = classify_bili_hook(title, ratio, tname)

        pic = (it.get("pic") or "").replace("http://", "https://")
        face = (it.get("owner", {}).get("face") or "").replace("http://", "https://")
        bvid = it.get("bvid", "")
        pub_ts = int(it.get("pubdate", 0))
        pub_date = dt.datetime.fromtimestamp(pub_ts, tz=dt.timezone.utc).strftime("%Y-%m-%d") if pub_ts else ""
        dur = int(it.get("duration", 0))

        records.append(
            {
                "id": f"bili_{mid}",
                "name": it.get("owner", {}).get("name", f"UP_{mid}"),
                "handle": f"UID:{mid}",
                "channelUrl": f"https://space.bilibili.com/{mid}",
                "avatar": face,
                "niche": niche,
                "subNiche": tname,
                "country": "CN",
                "platform": "Bilibili",
                "format": "短视频" if 0 < dur <= 90 else "中长视频",
                "subscribers": follower,
                "medianViews": follower,  # Baseline reference = follower count (粉播比)
                "breakoutViews": views,
                "outlierScore": ratio,  # Views-to-follower breakout multiple (粉播比)
                "viewsToSubs": ratio,
                "engagementRate": eng_rate,
                "biliStats": {"coins": coins, "favorites": favs, "likes": likes, "replies": replies},
                "agencyStatus": agency_status,
                "publicEmail": public_email,
                "scoutScore": min(99.5, round(ratio * 1.4 + eng_rate * 2.5, 1)),
                "breakoutVideo": {
                    "id": bvid,
                    "title": title,
                    "titleZh": title,
                    "url": f"https://www.bilibili.com/video/{bvid}",
                    "thumbnail": pic,
                    "publishedAt": pub_date,
                    "views": views,
                    "likes": likes,
                    "comments": replies,
                    "durationSec": dur,
                    "isShort": 0 < dur <= 90,
                },
                "recentHistory": [],
                "hookArchetype": hook_archetype,
                "hookInsight": hook_insight,
                "hookInsightZh": hook_insight,
            }
        )

    records.sort(key=lambda r: (r["outlierScore"], r["breakoutViews"]), reverse=True)
    top_bili = records[:50]
    for i, r in enumerate(top_bili, 1):
        r["rank"] = i

    if len(top_bili) < 5:
        print("WARNING: Too few Bilibili records fetched; preserving any existing snapshot.")
        return

    today_str = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    out = {
        "editionDate": today_str,
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "source": "Bilibili Public Popular & Weekly API",
        "durationSec": round(time.time() - t0, 1),
        "totalCreators": len(top_bili),
        "unsignedCount": sum(1 for r in top_bili if r["agencyStatus"] != "managed"),
        "directEmailCount": sum(1 for r in top_bili if r["publicEmail"]),
        "maxOutlier": top_bili[0]["outlierScore"] if top_bili else 0,
        "niches": sorted(list({r["niche"] for r in top_bili})),
        "creators": top_bili,
    }

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    out_path = DATA_DIR / "bilibili_snapshot.json"
    out_path.write_text(json.dumps(out, indent=2, ensure_ascii=False))
    print(
        f"\nDONE! Saved {len(top_bili)} Bilibili dark-horse UP主 -> {out_path}\n"
        f"  Unsigned: {out['unsignedCount']} | Emails: {out['directEmailCount']} | Max 粉播比: {out['maxOutlier']}x"
    )
    for r in top_bili[:8]:
        print(
            f"  #{r['rank']:02d} [{r['niche']}·{r['subNiche']}] {r['name']} ({r['subscribers']:,} 粉) | {r['outlierScore']}x 粉播比 ({r['breakoutViews']:,} 播放) | 投币 {r['biliStats']['coins']:,} | {r['breakoutVideo']['title'][:42]}"
        )


if __name__ == "__main__":
    main()
