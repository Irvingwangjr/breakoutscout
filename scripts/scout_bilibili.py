#!/usr/bin/env python3
"""
BreakoutScout — Bilibili Public Dark-Horse Creator Radar.
Filters out Blue-V enterprise/game-publisher official accounts and PV/TGA trailers,
cleanly maps Bilibili partitions (with dedicated AI 短剧 & AIGC trend detection),
and spots rising 2k–200k personal UP主 hitting >= 2.5x views-to-follower breakouts.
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

# Filter out game publishers / official PR trailers / announcements
OFFICIAL_TITLE_RE = re.compile(
    r"(首曝\s*PV|实机PV|实机演示|宣传片|概念PV|定档PV|TGA|官方账号|官方发布|前瞻特别节目|公测开启|全球预约|版本PV|开机测试.*PV)",
    re.IGNORECASE,
)
OFFICIAL_NAME_RE = re.compile(
    r"(官方|工作室官号|发行|游戏官方|手游|服务器|电视台|日报|新闻|融媒|卫视|官微|网警|消防|公安)",
    re.IGNORECASE,
)

AI_TREND_RE = re.compile(
    r"(aigc|ai短剧|ai动画|ai视频|ai制作|ai整活|ai月月|ai全民制作人|sora|seedance|可灵|即梦|runway|midjourney|【b站ai)",
    re.IGNORECASE,
)


def bili_get(url: str) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=12) as resp:
        return json.loads(resp.read().decode("utf-8"))


def map_clean_niche(tname: str, title: str, owner_name: str) -> str:
    combined = f"{title} {owner_name}"
    if AI_TREND_RE.search(combined):
        return "AI 短剧 & 创作"
    if any(k in title for k in ("我的世界", "Minecraft", "射击游戏", "桌面前线", "黑神话", "原神", "绝区零")):
        return "游戏 & 二次元"
    if any(k in tname for k in ("美食",)):
        return "美食探店"
    if any(k in tname for k in ("科技", "数码", "计算机", "软件", "极客", "人工智能", "野生技术")):
        return "科技 & 数码"
    if any(k in tname for k in ("知识", "科学", "科普", "社科", "人文", "历史", "财经", "商业")):
        return "知识 & 商业"
    if any(k in tname for k in ("游戏", "电竞", "单机", "手游", "动画", "鬼畜", "二次元", "MAD")):
        return "游戏 & 二次元"
    if any(k in tname for k in ("影视", "短片", "剧评", "预告")):
        return "影视 & 短片"
    if any(k in tname for k in ("时尚", "美妆", "穿搭", "护肤")):
        return "时尚美妆"
    if any(k in tname for k in ("运动", "健身", "体育")):
        return "运动健身"
    if any(k in tname for k in ("日常", "搞笑", "生活", "出行", "动物", "家居")):
        return "生活 & 搞笑"
    return "综合黑马"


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


def classify_bili_hook(title: str, ratio: float, niche: str, tname: str) -> tuple[str, str]:
    if niche == "AI 短剧 & 创作":
        return "AI 创作风口", f"小粉号借 AI 短剧/AIGC 叙事在 B站破圈，跑出 {ratio}× 粉播比，属于当下极具红利的低成本内容风口。"
    if any(k in title for k in ("测评", "实测", "横评", "对比", "值得买", "避坑", "拆解")):
        return "硬核测评 / 避坑", f"高决策意图测评选题，在「{tname}」分区跑出 {ratio}× 粉播比，天然契合品牌带货与商单植入。"
    if any(k in title for k in ("合集", "全流程", "保姆级", "教程", "攻略", "从0", "一文", "一口气")):
        return "干货合集 / 教程", f"高收藏复看型干货内容，撬动 {ratio}× 粉丝量级播放，长尾推荐流量极强。"
    if any(k in title for k in ("挑战", "尝试", "体验", "假如", "花", "天", "万", "元")):
        return "假设挑战 / 奇观", f"强反差/假设情景钩子拉满好奇心，以小博大跑出 {ratio}× 破圈播放。"
    if any(k in title for k in ("为什么", "真相", "居然", "千万别", "不要", "揭秘")):
        return "反常识 / 悬念钩子", f"强悬念与痛点反问标题，触发算法高完播与评论讨论（{ratio}× 粉播比）。"
    return "高热破圈爆款", f"在「{tname}」分区以小博大跑出 {ratio}× 粉播比，具备强起号势能。"


def main():
    t0 = time.time()
    raw_items: dict[str, dict] = {}

    print("=== Step 1: Fetching Bilibili Public Popular + Latest Weekly Series ===")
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

    try:
        ser = bili_get("https://api.bilibili.com/x/web-interface/popular/series/list")
        if ser.get("code") == 0:
            nums = [s["number"] for s in ser.get("data", {}).get("list", [])[:3]]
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

    best_by_mid: dict[int, dict] = {}
    for it in raw_items.values():
        mid = it.get("owner", {}).get("mid")
        if not mid:
            continue
        views = it.get("stat", {}).get("view", 0)
        if mid not in best_by_mid or views > best_by_mid[mid].get("stat", {}).get("view", 0):
            best_by_mid[mid] = it

    mids = list(best_by_mid.keys())
    print(f"=== Step 2: Fetching public UP cards for {len(mids)} candidates ===")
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

    records = []
    skipped_official = 0
    for mid, it in best_by_mid.items():
        card_data = cards.get(mid)
        if not card_data:
            continue

        # 1. Filter out Blue-V official enterprise/organization/media accounts (role 3, 4, 5, 6)
        #    and verified public figures/celebrities (athletes, actors, singers, TV hosts)
        card_obj = card_data.get("card", {}) or {}
        official = card_obj.get("Official", {}) or {}
        official_role = int(official.get("role", 0) or 0)
        official_title = str(official.get("title", "") or "")
        owner_name = it.get("owner", {}).get("name", f"UP_{mid}")
        title = it.get("title", "")

        is_celebrity = bool(
            re.search(
                r"(冠军|运动员|演员|歌手|导演|主持人|作家|明星|官方|卫视|新闻|工作室|传媒|机构)",
                official_title,
            )
        )
        if (
            official_role in (3, 4, 5, 6)
            or is_celebrity
            or OFFICIAL_TITLE_RE.search(title)
            or OFFICIAL_NAME_RE.search(owner_name)
        ):
            skipped_official += 1
            continue

        follower = int(card_data.get("follower", 0))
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
        if eng_rate < 0.4:
            continue

        sign = card_obj.get("sign", "") or ""
        desc = it.get("desc", "") or ""
        agency_status, public_email = detect_bili_agency(sign, desc)

        tname = it.get("tname", "综合")
        niche = map_clean_niche(tname, title, owner_name)
        hook_archetype, hook_insight = classify_bili_hook(title, ratio, niche, tname)

        pic = (it.get("pic") or "").replace("http://", "https://")
        face = (it.get("owner", {}).get("face") or "").replace("http://", "https://")
        bvid = it.get("bvid", "")
        pub_ts = int(it.get("pubdate", 0))
        pub_date = dt.datetime.fromtimestamp(pub_ts, tz=dt.timezone.utc).strftime("%Y-%m-%d") if pub_ts else ""
        dur = int(it.get("duration", 0))

        records.append(
            {
                "id": f"bili_{mid}",
                "name": owner_name,
                "handle": f"UID:{mid}",
                "channelUrl": f"https://space.bilibili.com/{mid}",
                "avatar": face,
                "niche": niche,
                "nicheZh": niche,
                "subNiche": tname,
                "country": "CN",
                "platform": "Bilibili",
                "format": "短视频" if 0 < dur <= 90 else "中长视频",
                "subscribers": follower,
                "medianViews": follower,
                "breakoutViews": views,
                "outlierScore": ratio,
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
                "hookArchetypeZh": hook_archetype,
                "hookInsight": hook_insight,
                "hookInsightZh": hook_insight,
            }
        )

    records.sort(key=lambda r: (r["outlierScore"], r["breakoutViews"]), reverse=True)
    top_bili = records[:50]
    for i, r in enumerate(top_bili, 1):
        r["rank"] = i

    if len(top_bili) < 5:
        print("WARNING: Too few Bilibili records fetched; preserving existing snapshot.")
        return

    today_str = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    out = {
        "editionDate": today_str,
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "source": "Bilibili Public Popular & Weekly API (Blue-V Filtered)",
        "durationSec": round(time.time() - t0, 1),
        "skippedOfficialCount": skipped_official,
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
        f"\nDONE! Saved {len(top_bili)} clean personal Bilibili dark-horse UP主 (filtered {skipped_official} official/PV accounts)\n"
        f"  Niches: {out['niches']} | Max 粉播比: {out['maxOutlier']}x"
    )
    for r in top_bili[:10]:
        print(
            f"  #{r['rank']:02d} [{r['niche']} · {r['subNiche']}] {r['name']} ({r['subscribers']:,} 粉) | {r['outlierScore']}x 粉播比 ({r['breakoutViews']:,} 播) | {r['breakoutVideo']['title'][:40]}"
        )


if __name__ == "__main__":
    main()
