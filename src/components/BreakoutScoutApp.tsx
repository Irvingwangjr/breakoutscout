"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Flame,
  Globe,
  Heart,
  LayoutGrid,
  ListOrdered,
  Mail,
  Moon,
  Play,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Tv,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trackEvent } from "@/lib/analytics";
import type { CreatorRecord, CreatorSnapshot } from "@/lib/types";

type Lang = "en" | "zh";
type SourceMode = "all" | "youtube" | "bilibili";
type ViewMode = "grid" | "table";
type ScopeMode = "top30" | "all";
type RegionMode = "all" | "tier1";
type SortMode = "outlier" | "views" | "subs_asc";

const TIER1_COUNTRIES = new Set(["US", "GB", "CA", "AU", "NZ", "IE", "DE", "FR", "NL", "SE"]);

function proxyImageUrl(url: string): string {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.hostname.endsWith(".hdslb.com")) {
      return `/api/img?url=${encodeURIComponent(url)}`;
    }
  } catch {
    // fallback
  }
  return url;
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function fmtNumZh(n: number): string {
  if (n >= 10_000) return `${(n / 10_000).toFixed(1)}万`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function truncateWords(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  const cut = str.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  const clean = lastSpace > maxLen * 0.5 ? cut.slice(0, lastSpace) : cut;
  return `${clean.replace(/[\s\-–—:,;(]+$/, "")}…`;
}

function buildPitchText(c: CreatorRecord, lang: Lang): string {
  const shortEnTitle = truncateWords(c.breakoutVideo.title, 48);
  const shortZhTitle = truncateWords(c.breakoutVideo.titleZh || c.breakoutVideo.title, 34);
  if (c.platform === "Bilibili") {
    return `你好 ${c.name}，

刚在 B 站刷到你的爆款视频《${c.breakoutVideo.title}》，播放冲到 ${fmtNumZh(c.breakoutViews)}（达到粉丝量的 ${c.outlierScore} 倍！），内容节奏和弹幕互动非常能打。

我们正在寻找「${c.niche}」方向有爆发力的潜力 UP 主做一期轻量品牌/产品植入合作（流程简单、不拖款、尊重原创作风格）。方便发一下你近期的商务报价或合作联系方式吗？

期待回复！`;
  }
  if (lang === "zh") {
    return `主题：很喜欢你那条爆款视频「${shortZhTitle}」— 聊聊合作？

Hey ${c.name},

Just saw your video "${c.breakoutVideo.title}" hit ${fmtNum(c.breakoutViews)} views (${c.outlierScore}x your channel median) — the ${c.hookArchetype.toLowerCase()} angle really stood out.

We're partnering with rising ${c.niche} creators this month for a straightforward paid integration (direct creator deal, fast turnaround). Would you be open to a quick 2-line brief and your rate card?

Best,
[Your Name]`;
  }
  return `Subject: Loved your "${shortEnTitle}" video — quick collab idea

Hey ${c.name},

Just saw your video "${c.breakoutVideo.title}" hit ${fmtNum(c.breakoutViews)} views (${c.outlierScore}x your usual average) — the ${c.hookArchetype.toLowerCase()} framing really stood out.

We're partnering with rising ${c.niche} creators this month for a straightforward paid integration (no agency middleman, fast turnaround). Would you be open to a quick 2-line brief and your current rate card?

Best,
[Your Name]`;
}

const COPY = {
  en: {
    dailyPill: "100% Free · Daily US & Global YouTube Radar",
    heroTitle: "Spot 3k–120k rising YouTube creators before agencies sign them.",
    heroSub:
      "Updated daily via YouTube Data API v3. 100% free & open — no paywall, no login: browse 12-video view trajectories, exact Outlier Scores (views ÷ same-format median), unsigned signals, and every direct business email.",
    sourceAll: "YouTube Global",
    sourceYT: "YouTube Global",
    sourceBili: "Bilibili",
    statTop: "Ranked Today",
    statUnsigned: "Unsigned Signals",
    statEmails: "Direct Emails",
    statMax: "Top Multiple",
    top30: "Top 30",
    topAll: "Show All",
    viewWall: "Video Wall",
    viewTable: "Ranked Table",
    searchPlaceholder: "Search creator, title, niche, or hook…",
    allNiches: "All Niches",
    allFormats: "All Formats",
    regionAll: "All Regions",
    regionTier1: "US & Tier-1 (US·UK·CA·AU)",
    sortOutlier: "Multiple ↓",
    sortViews: "Views ↓",
    sortSubs: "Smallest Subs ↑",
    unsignedOnly: "Unsigned Only",
    emailOnly: "Has Email",
    freeCsv: "Full CSV (Free)",
    statusDirect: "Unsigned · Direct",
    statusLikely: "Likely Unsigned",
    statusManaged: "Agency / Custom Domain",
    drawerChartTitle: "Last 12 Uploads Trajectory (Outlier vs Median)",
    drawerBiliTitle: "Bilibili Engagement Quality (Sanlian Signals)",
    drawerHookTitle: "Why It Broke Out",
    drawerPitchTitle: "1-Click Personalized Outreach Pitch",
    copyPitch: "Copy Pitch",
    copied: "Copied!",
    openVideo: "Watch Breakout Video",
    openChannel: "Open Channel",
    digestEyebrow: "100% Free Daily Email Digest · Sent After 06:00 UTC Refresh",
    digestTitle: "Get tomorrow's 10×+ rising creators in your inbox.",
    digestDesc:
      "One crisp morning email with today's top unsigned YouTube breakouts, exact outlier multiples, 1-line hook teardowns, and direct business emails. Zero spam, 1-click unsubscribe.",
    digestBullets: [
      "Top 10 new 10×+ rising channels every morning",
      "All public business emails & unsigned flags included free",
      "Filterable by niche (AI & Tech, Beauty, Fitness, Food & more)",
    ],
    digestEmailPlaceholder: "you@company.com",
    digestBtn: "Send Me the Daily Digest",
    digestBusy: "Subscribing…",
    digestInlineLabel: "Free Daily Email Digest:",
    digestInlineHint: "Get tomorrow's top 10×+ unsigned creators + emails in 1 morning email.",
    footerCopy: "BreakoutScout · 100% Free Daily Automated YouTube Radar · Updated 06:00 UTC",
  },
  zh: {
    dailyPill: "100% 免费 · 每日爆款选题与黑马雷达",
    heroTitle: "今日 B站 + YouTube 小号爆款选题与黑马雷达。",
    heroSub:
      "每天定时自动抓取：追踪 B站低粉百万播放黑马（含 AI 短剧风口与三连含金量）与 YouTube 全球爆款（全量中文译题 + 12 期走势图 + 全量公开邮箱），全站 100% 免费开放。",
    sourceAll: "双平台混看",
    sourceYT: "YouTube 全球（中文译题）",
    sourceBili: "B站 Bilibili 黑马",
    statTop: "当前入榜",
    statUnsigned: "疑似未签约",
    statEmails: "公开商务邮箱",
    statMax: "最高爆款倍数",
    top30: "精选 Top 30",
    topAll: "查看全部",
    viewWall: "爆款封面墙",
    viewTable: "排行榜表格",
    searchPlaceholder: "搜 UP 主 / 达人、中文或英文标题、赛道…",
    allNiches: "全部垂类",
    allFormats: "全部形态",
    regionAll: "全部地区",
    regionTier1: "欧美 Tier-1",
    sortOutlier: "爆款倍数 ↓",
    sortViews: "播放量 ↓",
    sortSubs: "小号优先 ↑",
    unsignedOnly: "仅未签约",
    emailOnly: "有公开邮箱",
    freeCsv: "免费下载完整 CSV",
    statusDirect: "未签约 · 直连",
    statusLikely: "大概率独立",
    statusManaged: "机构 / 企业域名",
    drawerChartTitle: "近 12 条视频播放量走势（橙色为爆款异动）",
    drawerBiliTitle: "B站三连含金量指标（投币 / 收藏 / 点赞 / 评论）",
    drawerHookTitle: "爆款钩子拆解",
    drawerPitchTitle: "一键复制定制建联话术（直贴私信 / Gmail / Sellbird）",
    copyPitch: "复制建联话术",
    copied: "已复制！",
    openVideo: "观看原爆款视频",
    openChannel: "打开主页",
    digestEyebrow: "100% 免费每日邮件早报 · 06:00 UTC 自动抓取后推送",
    digestTitle: "每天早上把最新 10×+ 黑马达人与选题发到你邮箱。",
    digestDesc:
      "全站零付费墙，直接免费刷。留个邮箱，每天一封精炼早报（含新冒头黑马榜单、爆款钩子拆解与公开直连邮箱），随时一键退订。",
    digestBullets: [
      "每日精选 Top 10 新爆款黑马与高增速小号",
      "附带公开直连商务邮箱与未签约信号",
      "可按垂类关注（AI 科技、美妆、健身、美食等）",
    ],
    digestEmailPlaceholder: "输入你的邮箱地址…",
    digestBtn: "免费订阅每日早报",
    digestBusy: "提交中…",
    digestInlineLabel: "免费每日早报：",
    digestInlineHint: "每天把最新 10×+ 飙升黑马与直连邮箱发到你邮箱。",
    footerCopy: "BreakoutScout · 100% 免费每日黑马雷达 · 06:00 UTC 自动刷新",
  },
};

export function BreakoutScoutApp({
  youtube,
  bilibili,
  slugMap = {},
}: {
  youtube: CreatorSnapshot;
  bilibili: CreatorSnapshot;
  slugMap?: Record<string, string>;
}) {
  const [lang, setLang] = useState<Lang>("en");
  const [isDark, setIsDark] = useState(false);
  const [source, setSource] = useState<SourceMode>("youtube");
  const [scope, setScope] = useState<ScopeMode>("top30");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedNiche, setSelectedNiche] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<string>("ALL");
  const [regionMode, setRegionMode] = useState<RegionMode>("all");
  const [sortMode, setSortMode] = useState<SortMode>("outlier");
  const [unsignedOnly, setUnsignedOnly] = useState<boolean>(false);
  const [emailOnly, setEmailOnly] = useState<boolean>(false);
  const [minOutlier, setMinOutlier] = useState<number>(0);
  const [query, setQuery] = useState<string>("");
  const [activeCreator, setActiveCreator] = useState<CreatorRecord | null>(null);
  const [copiedPitch, setCopiedPitch] = useState<boolean>(false);
  const [digestEmail, setDigestEmail] = useState<string>("");
  const [digestNiche, setDigestNiche] = useState<string>("ALL");
  const [digestBusy, setDigestBusy] = useState<boolean>(false);
  const [digestFeedback, setDigestFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const t = COPY[lang];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("lang") === "zh") {
      setLang("zh");
      setSource("bilibili");
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveCreator(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Enforce clean EN/ZH dual-track positioning:
  // EN mode -> pure YouTube overseas B2B creator scouting (hide Bilibili)
  // ZH mode -> Bilibili + YouTube Chinese-translated trend radar
  const effectiveSource: SourceMode = lang === "en" ? "youtube" : source;

  // Reset platform-specific sub-filters cleanly when switching Source tab
  const switchSource = (next: SourceMode) => {
    setSource(next);
    setSelectedNiche("ALL");
    setSelectedFormat("ALL");
    setDigestNiche("ALL");
    if (next === "bilibili") {
      setRegionMode("all");
      setEmailOnly(false);
    }
    trackEvent("source_switched", { source: next });
  };

  // Combined pool based on effective Source tab
  const sourcePool = useMemo(() => {
    if (effectiveSource === "youtube") return youtube.creators;
    if (effectiveSource === "bilibili") return bilibili.creators;
    // "all": interleave Top YouTube & Top Bilibili fairly instead of letting 粉播比 crush 中位数倍数
    const interleaved: CreatorRecord[] = [];
    const maxLen = Math.max(youtube.creators.length, bilibili.creators.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < bilibili.creators.length) interleaved.push(bilibili.creators[i]);
      if (i < youtube.creators.length) interleaved.push(youtube.creators[i]);
    }
    return interleaved.map((c, idx) => ({ ...c, rank: idx + 1 }));
  }, [effectiveSource, youtube.creators, bilibili.creators]);

  const biliAiTrendCreators = useMemo(
    () => bilibili.creators.filter((c) => c.niche === "AI 短剧 & 创作"),
    [bilibili.creators]
  );

  const activeNiches = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of sourcePool) {
      const label = lang === "zh" && c.nicheZh ? c.nicheZh : c.niche;
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name]) => name);
  }, [sourcePool, lang]);

  const activeStats = useMemo(() => {
    const total = sourcePool.length;
    const unsigned = sourcePool.filter((c) => c.agencyStatus !== "managed").length;
    const emails = sourcePool.filter((c) => Boolean(c.publicEmail)).length;
    const maxOutlier = sourcePool.length > 0 ? Math.max(...sourcePool.map((c) => c.outlierScore)) : 0;
    return { total, unsigned, emails, maxOutlier };
  }, [sourcePool]);

  // Filter & sort the FULL pool first, then apply Top 30 scope cap (so search/niche never drops #31+)
  const matchedAll = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = sourcePool.filter((c) => {
      const nicheLabel = lang === "zh" && c.nicheZh ? c.nicheZh : c.niche;
      if (selectedNiche !== "ALL" && nicheLabel !== selectedNiche) return false;
      if (selectedFormat !== "ALL" && c.format !== selectedFormat) return false;
      if (regionMode === "tier1" && !TIER1_COUNTRIES.has(c.country)) return false;
      if (unsignedOnly && c.agencyStatus === "managed") return false;
      if (emailOnly && !c.publicEmail) return false;
      if (minOutlier > 0 && c.outlierScore < minOutlier) return false;
      if (q) {
        const hay = `${c.name} ${c.handle} ${c.niche} ${c.nicheZh || ""} ${c.subNiche || ""} ${c.breakoutVideo.title} ${c.breakoutVideo.titleZh || ""} ${c.hookArchetype}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortMode === "views") return b.breakoutViews - a.breakoutViews;
      if (sortMode === "subs_asc") return a.subscribers - b.subscribers;
      return b.outlierScore - a.outlierScore || b.breakoutViews - a.breakoutViews;
    });
  }, [sourcePool, lang, selectedNiche, selectedFormat, regionMode, sortMode, unsignedOnly, emailOnly, minOutlier, query]);

  const filtered = useMemo(
    () => (scope === "top30" ? matchedAll.slice(0, 30) : matchedAll),
    [matchedAll, scope]
  );

  const openDossier = (c: CreatorRecord) => {
    setActiveCreator(c);
    setCopiedPitch(false);
    trackEvent("dossier_opened", { platform: c.platform, rank: c.rank, outlier: c.outlierScore });
  };

  const copyPitch = async (c: CreatorRecord) => {
    try {
      await navigator.clipboard.writeText(buildPitchText(c, lang));
      setCopiedPitch(true);
      trackEvent("pitch_email_copied", { platform: c.platform, rank: c.rank });
      setTimeout(() => setCopiedPitch(false), 2000);
    } catch {
      // ignore
    }
  };

  const downloadFullCsv = () => {
    const rowsData = sourcePool;
    trackEvent("full_csv_downloaded", { source: effectiveSource, count: rowsData.length, lang });
    const header = [
      "Rank",
      "Platform",
      "Name",
      "Niche",
      "Format",
      "Country",
      "Followers",
      "BreakoutViews",
      "OutlierMultiple",
      "Engagement%",
      "AgencyStatus",
      "EstFairDealUSD",
      "PublicEmail",
      "Instagram",
      "TikTok",
      "Linktree",
      "TitleOriginal",
      ...(lang === "zh" ? ["TitleZH"] : []),
      "ChannelURL",
      "VideoURL",
    ];
    const rows = rowsData.map((r) => [
      r.rank,
      r.platform,
      `"${r.name.replace(/"/g, '""')}"`,
      `"${lang === "zh" ? r.nicheZh || r.niche : r.niche}"`,
      r.format,
      r.country,
      r.subscribers,
      r.breakoutViews,
      `${r.outlierScore}x`,
      `${r.engagementRate}%`,
      r.agencyStatus,
      r.estFairRate ? `$${r.estFairRate.low}-$${r.estFairRate.high}` : "",
      r.publicEmail || "",
      r.socials?.instagram || "",
      r.socials?.tiktok || "",
      r.socials?.linktree || "",
      `"${r.breakoutVideo.title.replace(/"/g, '""')}"`,
      ...(lang === "zh" ? [`"${(r.breakoutVideo.titleZh || r.breakoutVideo.title).replace(/"/g, '""')}"`] : []),
      r.channelUrl,
      r.breakoutVideo.url,
    ]);
    const csv = ["\ufeff" + header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `breakoutscout_${effectiveSource}_full_${youtube.editionDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubscribe = async (e: React.FormEvent, placement: "inline" | "footer") => {
    e.preventDefault();
    const trimmed = digestEmail.trim();
    if (!trimmed) return;
    setDigestBusy(true);
    setDigestFeedback(null);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, niche: digestNiche, lang }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (res.ok && data.ok) {
        trackEvent("daily_digest_subscribed", {
          placement,
          niche: digestNiche,
          lang,
          email: trimmed,
        });
        setDigestFeedback({ ok: true, text: data.message || "Subscribed!" });
        setDigestEmail("");
      } else {
        setDigestFeedback({ ok: false, text: data.error || "Please check your email." });
      }
    } catch {
      setDigestFeedback({ ok: false, text: "Network error — please try again." });
    } finally {
      setDigestBusy(false);
    }
  };

  const renderStatusPill = (status: CreatorRecord["agencyStatus"]) => {
    if (status === "unsigned_direct") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          {t.statusDirect}
        </span>
      );
    }
    if (status === "likely_unsigned") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300">
          {t.statusLikely}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
        {t.statusManaged}
      </span>
    );
  };

  const formatOptions =
    effectiveSource === "bilibili"
      ? ["ALL", "短视频", "中长视频"]
      : effectiveSource === "youtube"
      ? ["ALL", "Shorts", "Long-Form"]
      : ["ALL", "Shorts", "Long-Form", "短视频", "中长视频"];

  return (
    <div className="relative min-h-screen">
      {/* Subtle Ambient Wash */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-orange-400/10 blur-3xl dark:bg-orange-500/10" />
        <div className="absolute -right-24 top-8 h-[24rem] w-[24rem] rounded-full bg-pink-400/10 blur-3xl dark:bg-pink-500/10" />
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <a href="#" className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background shadow-xs">
                <Radar className="size-4" />
              </div>
              <span className="text-base font-extrabold tracking-[-0.025em] text-foreground">
                BreakoutScout
              </span>
            </a>
            <Badge
              variant="outline"
              className="hidden rounded-full border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 sm:inline-flex"
            >
              <span className="mr-1.5 size-1.5 rounded-full bg-emerald-500" />
              {lang === "en"
                ? `${youtube.editionDate} · ${youtube.totalCreators} Rising Creators`
                : `${youtube.editionDate} · B站 ${bilibili.totalCreators} + YT ${youtube.totalCreators}`}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden rounded-full text-xs font-semibold md:inline-flex"
              onClick={downloadFullCsv}
            >
              <Download data-icon="inline-start" />
              {t.freeCsv}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="rounded-full"
              onClick={() => setIsDark((d) => !d)}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun /> : <Moon />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full font-mono text-xs"
              onClick={() => {
                const next = lang === "zh" ? "en" : "zh";
                setLang(next);
                setSelectedNiche("ALL");
                setSelectedFormat("ALL");
                setDigestNiche("ALL");
                setEmailOnly(false);
                setSource(next === "en" ? "youtube" : "bilibili");
                trackEvent("lang_switched", { lang: next });
              }}
            >
              {lang === "zh" ? "EN (US)" : "中文版"}
            </Button>
            <Button
              size="sm"
              className="rounded-full text-xs font-bold"
              render={<a href="#digest" />}
            >
              <Mail data-icon="inline-start" />
              {lang === "zh" ? "免费早报" : "Daily Digest"}
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-7 sm:px-8">
        {/* Masthead */}
        <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-0.5 text-xs font-semibold text-orange-700 dark:text-orange-300">
              <Flame className="size-3.5" />
              {t.dailyPill} · {youtube.editionDate}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-4xl lg:text-[2.7rem]">
              {t.heroTitle}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t.heroSub}
            </p>
          </div>

          {/* Dynamic KPI Strip (updates live with Source tab!) */}
          <div className="grid shrink-0 grid-cols-4 gap-2.5">
            {[
              { label: t.statTop, val: String(activeStats.total), cls: "text-foreground" },
              { label: t.statUnsigned, val: String(activeStats.unsigned), cls: "text-emerald-600 dark:text-emerald-400" },
              effectiveSource === "bilibili"
                ? {
                    label: "百万播放黑马",
                    val: String(bilibili.creators.filter((c) => c.breakoutViews >= 1_000_000).length),
                    cls: "text-pink-600 dark:text-pink-400",
                  }
                : { label: t.statEmails, val: String(activeStats.emails), cls: "text-sky-600 dark:text-sky-400" },
              { label: t.statMax, val: `${activeStats.maxOutlier}×`, cls: "text-orange-600 dark:text-orange-400" },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-center shadow-2xs"
              >
                <div className={`font-mono text-lg font-extrabold tabular-nums sm:text-xl ${k.cls}`}>
                  {k.val}
                </div>
                <div className="text-[10px] font-medium text-muted-foreground">{k.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* EN-ONLY SLIM INLINE DAILY EMAIL DIGEST BAR */}
        {lang === "en" && (
          <section className="mt-5 flex flex-col gap-2 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/[0.07] via-sky-500/[0.05] to-transparent px-4 py-3">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 font-bold text-white">
                  <Mail className="size-3" />
                  {t.digestInlineLabel}
                </span>
                <span className="font-medium text-foreground">{t.digestInlineHint}</span>
              </div>
              <form
                onSubmit={(e) => handleSubscribe(e, "inline")}
                className="flex shrink-0 items-center gap-2"
              >
                <input
                  type="email"
                  required
                  value={digestEmail}
                  onChange={(e) => setDigestEmail(e.target.value)}
                  placeholder={t.digestEmailPlaceholder}
                  className="h-8 w-52 rounded-full border border-border bg-background px-3 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-emerald-500"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={digestBusy}
                  className="h-8 rounded-full px-3.5 text-xs font-bold"
                >
                  {digestBusy ? t.digestBusy : "Subscribe Free"}
                </Button>
              </form>
            </div>
            {digestFeedback && (
              <p
                className={`text-xs font-semibold ${
                  digestFeedback.ok
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {digestFeedback.text}
              </p>
            )}
          </section>
        )}

        {/* ZH-ONLY TODAY'S BREAKOUT WIND SIGNAL (AI 短剧百万破圈风口) */}
        {lang === "zh" && biliAiTrendCreators.length > 0 && (
          <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-500/30 bg-gradient-to-r from-pink-500/[0.08] via-orange-500/[0.06] to-transparent px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FB7299] px-2.5 py-0.5 font-bold text-white">
                <Sparkles className="size-3" />
                今日风口信号
              </span>
              <span className="font-semibold text-foreground">
                今日发现 <strong>{biliAiTrendCreators.length} 位</strong> B站 1–4 万粉小号靠「AI 短剧 / AIGC」破百万播放
                （如 {biliAiTrendCreators.slice(0, 2).map((c) => `${c.name} ${fmtNumZh(c.breakoutViews)}`).join("、")}）
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSource("bilibili");
                setSelectedNiche("AI 短剧 & 创作");
                setSelectedFormat("ALL");
                setEmailOnly(false);
                setMinOutlier(0);
                setQuery("");
                setScope("all");
              }}
              className="rounded-full border border-pink-500/40 bg-background px-3 py-1 text-xs font-bold text-pink-700 hover:bg-pink-500 hover:text-white dark:text-pink-300"
            >
              一键只看 AI 短剧黑马 →
            </button>
          </section>
        )}

        {/* DEDICATED SOURCE / PLATFORM SWITCHER BAR */}
        <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            {lang === "zh" ? (
              <>
                <button
                  type="button"
                  onClick={() => switchSource("bilibili")}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all ${
                    effectiveSource === "bilibili"
                      ? "border-pink-500/50 bg-[#FB7299] text-white shadow-sm"
                      : "border-border bg-background text-foreground hover:border-pink-400/60"
                  }`}
                >
                  <Tv className="size-3.5" />
                  <span>{t.sourceBili}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      effectiveSource === "bilibili" ? "bg-white/20 text-white" : "bg-pink-500/12 text-pink-600 dark:text-pink-300"
                    }`}
                  >
                    {bilibili.totalCreators}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => switchSource("youtube")}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all ${
                    effectiveSource === "youtube"
                      ? "border-red-500/50 bg-red-600 text-white shadow-sm"
                      : "border-border bg-background text-foreground hover:border-red-400/50"
                  }`}
                >
                  <Play className="size-3.5 fill-current" />
                  <span>{t.sourceYT}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      effectiveSource === "youtube" ? "bg-white/20 text-white" : "bg-red-500/12 text-red-600 dark:text-red-300"
                    }`}
                  >
                    {youtube.totalCreators}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => switchSource("all")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    effectiveSource === "all"
                      ? "bg-foreground text-background shadow-sm"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Globe className="size-3.5" />
                  <span>{t.sourceAll}</span>
                  <span className="rounded-full bg-black/15 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/15">
                    {youtube.totalCreators + bilibili.totalCreators}
                  </span>
                </button>
              </>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-sm">
                <Play className="size-3.5 fill-current" />
                <span>YouTube Global Rising Creators</span>
                <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">
                  {youtube.totalCreators}
                </span>
              </div>
            )}
          </div>

          {/* Right side: Scope + View Mode */}
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-border bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setScope("top30")}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  scope === "top30"
                    ? "bg-foreground text-background shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.top30}
              </button>
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  scope === "all"
                    ? "bg-foreground text-background shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.topAll} ({sourcePool.length})
              </button>
            </div>

            <div className="inline-flex rounded-full border border-border bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  viewMode === "grid"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="size-3.5" />
                <span className="hidden sm:inline">{t.viewWall}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  viewMode === "table"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ListOrdered className="size-3.5" />
                <span className="hidden sm:inline">{t.viewTable}</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECONDARY FILTER BAR (Adapts dynamically to YouTube vs Bilibili) */}
        <section className="mt-3 rounded-2xl border border-border bg-card/90 p-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                id="radar-search"
                name="radar-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-8 w-full rounded-full border border-input bg-background pl-8 pr-3 text-xs text-foreground outline-none focus:border-emerald-500"
              />
            </div>

            {formatOptions.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setSelectedFormat(fmt)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  selectedFormat === fmt
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {fmt === "ALL" ? t.allFormats : fmt}
              </button>
            ))}

            {effectiveSource !== "bilibili" && (
              <button
                type="button"
                onClick={() => setRegionMode((r) => (r === "all" ? "tier1" : "all"))}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  regionMode === "tier1"
                    ? "border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {regionMode === "tier1" ? t.regionTier1 : t.regionAll}
              </button>
            )}

            <select
              aria-label="Sort creators"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="h-7 rounded-full border border-border bg-background px-2.5 text-[11px] font-semibold text-foreground outline-none focus:border-emerald-500"
            >
              <option value="outlier">{t.sortOutlier}</option>
              <option value="views">{t.sortViews}</option>
              <option value="subs_asc">{t.sortSubs}</option>
            </select>

            <button
              type="button"
              onClick={() => setUnsignedOnly((v) => !v)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                unsignedOnly
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.unsignedOnly}
            </button>

            {effectiveSource !== "bilibili" && (
              <button
                type="button"
                onClick={() => setEmailOnly((v) => !v)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  emailOnly
                    ? "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.emailOnly}
              </button>
            )}

            {[0, 5, 10, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMinOutlier(m)}
                className={`rounded-full border px-2 py-1 font-mono text-[11px] font-semibold ${
                  minOutlier === m
                    ? "border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {m === 0 ? "Any×" : `${m}×+`}
              </button>
            ))}
          </div>

          {/* Adaptive Niche Pills */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
            <button
              type="button"
              onClick={() => setSelectedNiche("ALL")}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                selectedNiche === "ALL"
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.allNiches}
            </button>
            {activeNiches.map((niche) => (
              <button
                key={niche}
                type="button"
                onClick={() => setSelectedNiche(niche)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  selectedNiche === niche
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {niche}
              </button>
            ))}
            <span className="ml-auto text-[11px] text-muted-foreground">
              Showing <strong>{filtered.length}</strong>
            </span>
          </div>
        </section>

        {/* VIDEO WALL (DEFAULT) OR RANKED TABLE */}
        {viewMode === "grid" ? (
          <section className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => {
              const isBili = c.platform === "Bilibili";
              const hist = c.recentHistory?.slice(-8) ?? [];
              const maxV = Math.max(...hist.map((h) => h.views), 1);
              const primaryTitle =
                lang === "zh" && c.breakoutVideo.titleZh
                  ? c.breakoutVideo.titleZh
                  : c.breakoutVideo.title;
              const showEnSubtitle =
                lang === "zh" &&
                !isBili &&
                c.breakoutVideo.titleZh &&
                c.breakoutVideo.titleZh !== c.breakoutVideo.title;

              return (
                <article
                  key={c.id}
                  onClick={() => openDossier(c)}
                  className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg"
                >
                  <div>
                    {/* Cover Thumbnail (Eager loaded via Edge-cached /api/img proxy for Bilibili = zero black boxes!) */}
                    <div className="relative aspect-video overflow-hidden bg-muted">
                      {c.breakoutVideo.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={proxyImageUrl(c.breakoutVideo.thumbnail)}
                          alt={primaryTitle}
                          loading="eager"
                          referrerPolicy="no-referrer"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />

                      {/* Top-Left: Rank + Source Badge */}
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold shadow ${
                            c.rank === 1
                              ? "bg-amber-400 text-slate-950"
                              : c.rank <= 3
                              ? "bg-white text-slate-950"
                              : "bg-black/75 text-white backdrop-blur-md"
                          }`}
                        >
                          #{c.rank}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow backdrop-blur-md ${
                            isBili ? "bg-[#FB7299]/90" : "bg-red-600/90"
                          }`}
                        >
                          {isBili ? "B站" : "YT"} · {isBili ? c.subNiche || c.format : c.format}
                        </span>
                      </div>

                      {/* Top-Right: Explicit Formula Label (中位数 X× vs 粉播比 X×) */}
                      <span
                        className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-extrabold text-white shadow-md ${
                          isBili ? "bg-[#FB7299]" : c.outlierScore >= 20 ? "bg-orange-600" : "bg-amber-600"
                        }`}
                      >
                        <Flame className="size-3" />
                        {isBili ? `粉播 ${c.outlierScore}×` : lang === "zh" ? `中位 ${c.outlierScore}×` : `${c.outlierScore}×`}
                      </span>

                      {/* Bottom Cover Overlay */}
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between font-mono text-[11px] text-white">
                        <span className="font-bold">
                          {isBili ? `${fmtNumZh(c.breakoutViews)} 播放` : `${fmtNum(c.breakoutViews)} views`}
                          <span className="ml-1 font-normal text-white/75">
                            {isBili
                              ? `(${fmtNumZh(c.subscribers)} 粉)`
                              : `(med ${fmtNum(c.medianViews)})`}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[10px]">
                          {isBili ? (
                            <>
                              <Coins className="size-3 text-pink-300" />
                              {fmtNumZh(c.biliStats?.coins || 0)} 投币
                            </>
                          ) : (
                            <>
                              <BarChart3 className="size-3 text-orange-300" />
                              12-vid
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {c.avatar && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={proxyImageUrl(c.avatar)}
                              alt={c.name}
                              width={28}
                              height={28}
                              referrerPolicy="no-referrer"
                              className="size-7 shrink-0 rounded-full border border-border object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-foreground">
                              {c.name}
                            </div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {isBili ? `${fmtNumZh(c.subscribers)} 粉` : `${fmtNum(c.subscribers)} subs`} ·{" "}
                              {lang === "zh" && c.nicheZh ? c.nicheZh : c.niche} · {c.country}
                            </div>
                          </div>
                        </div>
                        {renderStatusPill(c.agencyStatus)}
                      </div>

                      <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                        {primaryTitle}
                      </h3>
                      {showEnSubtitle && (
                        <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground/80">
                          {c.breakoutVideo.title}
                        </p>
                      )}

                      {/* Platform-Specific Micro-Visual Strip */}
                      {isBili && c.biliStats ? (
                        <div className="mt-3 flex items-center justify-between rounded-xl border border-pink-500/20 bg-pink-500/[0.05] px-3 py-2 font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1 text-pink-700 dark:text-pink-300">
                            <Heart className="size-3" />
                            {fmtNumZh(c.biliStats.likes)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                            <Coins className="size-3" />
                            {fmtNumZh(c.biliStats.coins)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300">
                            <Star className="size-3" />
                            {fmtNumZh(c.biliStats.favorites)}
                          </span>
                          <span className="rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {c.hookArchetype}
                          </span>
                        </div>
                      ) : hist.length > 0 ? (
                        <div className="mt-3 flex items-end gap-1 rounded-xl border border-border/70 bg-muted/35 px-2.5 py-2">
                          <div className="flex h-8 flex-1 items-end gap-1">
                            {hist.map((pt) => {
                              const pct = Math.max(12, Math.round((pt.views / maxV) * 100));
                              return (
                                <div key={pt.id} className="flex h-full flex-1 items-end">
                                  <div
                                    className={`w-full rounded-t-xs ${
                                      pt.isBreakout
                                        ? "bg-orange-500"
                                        : "bg-slate-400/45 dark:bg-slate-500/45"
                                    }`}
                                    style={{ height: `${pct}%` }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                          <span className="ml-2 shrink-0 rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {c.estFairRate
                              ? `Est. $${c.estFairRate.low}–$${c.estFairRate.high}`
                              : lang === "zh" && c.hookArchetypeZh
                              ? c.hookArchetypeZh
                              : c.hookArchetype}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between border-t border-border/70 bg-muted/20 px-4 py-2.5 text-[11px]">
                    {c.publicEmail ? (
                      <span className="inline-flex min-w-0 items-center gap-1 font-mono text-emerald-700 dark:text-emerald-300">
                        <Mail className="size-3 shrink-0" />
                        <span className="truncate">{c.publicEmail}</span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {lang === "zh" ? `互动率 ${c.engagementRate}%` : `${c.engagementRate}% eng`} ·{" "}
                        {c.breakoutVideo.publishedAt}
                      </span>
                    )}
                    {!isBili && slugMap[c.id] ? (
                      <a
                        href={`/creator/${slugMap[c.id]}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-foreground hover:underline"
                      >
                        {lang === "zh" ? "看档案" : "Profile"}
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-foreground">
                        {lang === "zh" ? "看档案" : "Dossier"}
                        <ArrowUpRight className="size-3.5" />
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          /* RANKED TABLE VIEW */
          <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Followers</th>
                    <th className="px-4 py-3">Multiple</th>
                    <th className="px-4 py-3">Breakout Title</th>
                    <th className="px-4 py-3">Signal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((c) => {
                    const isBili = c.platform === "Bilibili";
                    const title =
                      lang === "zh" && c.breakoutVideo.titleZh
                        ? c.breakoutVideo.titleZh
                        : c.breakoutVideo.title;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => openDossier(c)}
                        className="cursor-pointer transition-colors hover:bg-muted/35"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-bold text-muted-foreground">
                          #{c.rank}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                              isBili ? "bg-[#FB7299]" : "bg-red-600"
                            }`}
                          >
                            {isBili ? "B站" : "YouTube"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {c.avatar && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={proxyImageUrl(c.avatar)}
                                alt={c.name}
                                width={30}
                                height={30}
                                referrerPolicy="no-referrer"
                                className="size-7 rounded-full border border-border object-cover"
                              />
                            )}
                            <div>
                              <div className="font-semibold text-foreground">{c.name}</div>
                              <div className="text-[11px] text-muted-foreground">
                                {lang === "zh" && c.nicheZh ? c.nicheZh : c.niche} · {c.country}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums">
                          {isBili ? fmtNumZh(c.subscribers) : fmtNum(c.subscribers)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-0.5 font-mono text-xs font-extrabold text-orange-700 dark:text-orange-300">
                            <Flame className="size-3" />
                            {c.outlierScore}×
                          </span>
                        </td>
                        <td className="max-w-[340px] px-4 py-3">
                          <div className="line-clamp-1 font-medium text-foreground">{title}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {isBili ? `${fmtNumZh(c.breakoutViews)} 播放` : `${fmtNum(c.breakoutViews)} views`}
                          </div>
                        </td>
                        <td className="px-4 py-3">{renderStatusPill(c.agencyStatus)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Expand Button when more than 30 matched items exist */}
        {scope === "top30" && matchedAll.length > 30 && (
          <div className="mt-8 text-center">
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="rounded-full px-8 font-bold"
              onClick={() => setScope("all")}
            >
              {lang === "zh"
                ? `展开全部 ${matchedAll.length} 位匹配黑马（免费）`
                : `Show All ${matchedAll.length} Matching Creators (Free)`}
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        )}

        {/* 100% Free Daily Email Digest Section */}
        <section id="digest" className="mt-20 scroll-mt-24 border-t border-border pt-14">
          <Card className="overflow-hidden border-emerald-500/35 bg-gradient-to-br from-emerald-50/75 via-card to-sky-50/50 shadow-lg shadow-emerald-500/5 dark:from-emerald-950/35 dark:via-card dark:to-sky-950/20">
            <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="size-3.5" />
                  {t.digestEyebrow}
                </p>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-[-0.03em] text-foreground sm:text-3xl">
                  {t.digestTitle}
                </h2>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  {t.digestDesc}
                </p>
                <div className="mt-4 flex flex-col gap-2 text-xs text-foreground/90">
                  {t.digestBullets.map((b) => (
                    <div key={b} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5">
                <form
                  onSubmit={(e) => handleSubscribe(e, "footer")}
                  className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm"
                >
                  <label className="text-xs font-semibold text-foreground">
                    {lang === "zh" ? "接收邮箱" : "Work or personal email"}
                    <input
                      type="email"
                      required
                      value={digestEmail}
                      onChange={(e) => setDigestEmail(e.target.value)}
                      placeholder={t.digestEmailPlaceholder}
                      className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-emerald-500"
                    />
                  </label>
                  <label className="text-xs font-semibold text-foreground">
                    {lang === "zh" ? "关注垂类（可选）" : "Preferred niche (optional)"}
                    <select
                      value={digestNiche}
                      onChange={(e) => setDigestNiche(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-emerald-500"
                    >
                      <option value="ALL">{t.allNiches}</option>
                      {activeNiches.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={digestBusy}
                    className="mt-1 h-10 w-full rounded-full font-bold"
                  >
                    <Mail data-icon="inline-start" />
                    {digestBusy ? t.digestBusy : t.digestBtn}
                    <ArrowRight data-icon="inline-end" />
                  </Button>
                  {digestFeedback && (
                    <p
                      className={`text-xs font-semibold ${
                        digestFeedback.ok
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {digestFeedback.text}
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                    <span>{lang === "zh" ? "100% 免费 · 随时退订" : "100% Free · Zero spam"}</span>
                    <button
                      type="button"
                      onClick={downloadFullCsv}
                      className="inline-flex items-center gap-1 font-semibold text-foreground underline-offset-2 hover:underline"
                    >
                      <Download className="size-3" />
                      {t.freeCsv}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </Card>
        </section>
      </main>

      {/* SLIDE-OVER DOSSIER DRAWER */}
      {activeCreator && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setActiveCreator(null)}
        >
          <aside
            className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {activeCreator.avatar && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={proxyImageUrl(activeCreator.avatar)}
                    alt={activeCreator.name}
                    referrerPolicy="no-referrer"
                    className="size-12 rounded-full border border-border object-cover"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                        activeCreator.platform === "Bilibili" ? "bg-[#FB7299]" : "bg-red-600"
                      }`}
                    >
                      {activeCreator.platform === "Bilibili" ? "Bilibili" : "YouTube"} #{activeCreator.rank}
                    </span>
                    <h2 className="text-lg font-extrabold text-foreground">
                      {activeCreator.name}
                    </h2>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {lang === "zh" && activeCreator.nicheZh
                        ? activeCreator.nicheZh
                        : activeCreator.niche}
                    </span>
                    <span>·</span>
                    <span>{activeCreator.country}</span>
                    {renderStatusPill(activeCreator.agencyStatus)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveCreator(null)}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close dossier"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Cover Preview */}
            <a
              href={activeCreator.breakoutVideo.url}
              target="_blank"
              rel="noreferrer"
              className="group relative mt-5 block overflow-hidden rounded-2xl border border-border bg-slate-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proxyImageUrl(activeCreator.breakoutVideo.thumbnail)}
                alt={activeCreator.breakoutVideo.title}
                referrerPolicy="no-referrer"
                className="aspect-video w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                <span className="flex size-12 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-lg">
                  <Play className="ml-0.5 size-5 fill-current" />
                </span>
              </div>
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-orange-600 px-3 py-1 font-mono text-xs font-extrabold text-white">
                <Flame className="size-3.5" />
                {activeCreator.outlierScore}× {activeCreator.platform === "Bilibili" ? "粉播比" : "Outlier"}
              </span>
            </a>

            <h3 className="mt-3 text-base font-bold text-foreground">
              {lang === "zh" && activeCreator.breakoutVideo.titleZh
                ? activeCreator.breakoutVideo.titleZh
                : activeCreator.breakoutVideo.title}
            </h3>
            {lang === "zh" &&
              activeCreator.platform === "YouTube" &&
              activeCreator.breakoutVideo.titleZh && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  原题：{activeCreator.breakoutVideo.title}
                </p>
              )}

            {/* Platform-Specific Metrics Panel */}
            {activeCreator.platform === "Bilibili" && activeCreator.biliStats ? (
              <div className="mt-4 rounded-2xl border border-pink-500/25 bg-pink-500/[0.05] p-4">
                <div className="text-xs font-bold text-pink-700 dark:text-pink-300">
                  {t.drawerBiliTitle}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "粉丝数", val: fmtNumZh(activeCreator.subscribers) },
                    { label: "播放量", val: fmtNumZh(activeCreator.breakoutViews) },
                    { label: "投币数", val: fmtNumZh(activeCreator.biliStats.coins) },
                    { label: "收藏数", val: fmtNumZh(activeCreator.biliStats.favorites) },
                  ].map((m) => (
                    <div key={m.label} className="rounded-xl border border-border bg-card p-2.5">
                      <div className="font-mono text-sm font-extrabold text-foreground">
                        {m.val}
                      </div>
                      <div className="text-[10px] text-muted-foreground">{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
                  {[
                    { label: "Subs", val: fmtNum(activeCreator.subscribers) },
                    { label: "Median", val: fmtNum(activeCreator.medianViews) },
                    { label: "Breakout", val: fmtNum(activeCreator.breakoutViews) },
                    { label: "Eng %", val: `${activeCreator.engagementRate}%` },
                    ...(activeCreator.estFairRate
                      ? [
                          {
                            label: "Est. Fair Deal",
                            val: `$${activeCreator.estFairRate.low}–$${activeCreator.estFairRate.high}`,
                          },
                        ]
                      : []),
                  ].map((m) => (
                    <div key={m.label} className="rounded-xl border border-border bg-muted/40 p-2.5">
                      <div className="font-mono text-sm font-extrabold text-foreground tabular-nums">
                        {m.val}
                      </div>
                      <div className="text-[10px] text-muted-foreground">{m.label}</div>
                    </div>
                  ))}
                </div>

                {activeCreator.recentHistory && activeCreator.recentHistory.length > 0 && (
                  <div className="mt-4 rounded-2xl border border-border bg-muted/30 p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                      <span>{t.drawerChartTitle}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        med {fmtNum(activeCreator.medianViews)}
                      </span>
                    </div>
                    <div className="mt-4 flex h-28 items-end gap-1.5">
                      {(() => {
                        const maxV = Math.max(
                          ...activeCreator.recentHistory.map((h) => h.views),
                          1
                        );
                        return activeCreator.recentHistory.map((pt) => {
                          const pct = Math.max(8, Math.round((pt.views / maxV) * 100));
                          return (
                            <div
                              key={pt.id}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                              title={`${pt.publishedAt || "Upload"} · ${fmtNum(pt.views)} views`}
                            >
                              <div
                                className={`w-full rounded-t-md ${
                                  pt.isBreakout
                                    ? "bg-gradient-to-t from-orange-600 to-amber-400"
                                    : "bg-slate-400/50 dark:bg-slate-600/70"
                                }`}
                                style={{ height: `${pct}%` }}
                              />
                              <span className="font-mono text-[9px] text-muted-foreground">
                                {fmtNum(pt.views)}
                              </span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Hook Teardown */}
            <div className="mt-4 rounded-2xl border border-orange-500/25 bg-orange-500/[0.06] p-4">
              <div className="text-xs font-bold text-orange-700 dark:text-orange-300">
                {t.drawerHookTitle} ·{" "}
                {lang === "zh" && activeCreator.hookArchetypeZh
                  ? activeCreator.hookArchetypeZh
                  : activeCreator.hookArchetype}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-foreground/85">
                {lang === "zh" && activeCreator.hookInsightZh
                  ? activeCreator.hookInsightZh
                  : activeCreator.hookInsight}
              </p>
            </div>

            {/* Links */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a
                href={activeCreator.breakoutVideo.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background hover:opacity-90"
              >
                <Play className="size-3.5" />
                {t.openVideo}
              </a>
              <a
                href={activeCreator.channelUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                {t.openChannel}
                <ExternalLink className="size-3" />
              </a>
              {activeCreator.publicEmail ? (
                <a
                  href={`mailto:${activeCreator.publicEmail}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-3.5 py-2 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <Mail className="size-3.5" />
                  {activeCreator.publicEmail}
                </a>
              ) : null}
              {activeCreator.socials?.instagram && (
                <a
                  href={activeCreator.socials.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-pink-500/35 bg-pink-500/10 px-3 py-2 text-xs font-bold text-pink-700 hover:bg-pink-500/20 dark:text-pink-300"
                >
                  Instagram ↗
                </a>
              )}
              {activeCreator.socials?.tiktok && (
                <a
                  href={activeCreator.socials.tiktok}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-2 text-xs font-bold text-foreground hover:bg-muted/80"
                >
                  TikTok ↗
                </a>
              )}
              {activeCreator.socials?.linktree && (
                <a
                  href={activeCreator.socials.linktree}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
                >
                  Link-in-Bio ↗
                </a>
              )}
            </div>

            {/* 1-Click Pitch */}
            <div className="mt-5 rounded-2xl border border-border bg-muted/35 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">{t.drawerPitchTitle}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 rounded-full text-xs font-semibold"
                  onClick={() => copyPitch(activeCreator)}
                >
                  {copiedPitch ? (
                    <Check className="mr-1 size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="mr-1 size-3.5" />
                  )}
                  {copiedPitch ? t.copied : t.copyPitch}
                </Button>
              </div>
              <pre className="mt-2.5 whitespace-pre-wrap rounded-xl border border-border bg-background p-3 font-sans text-xs leading-relaxed text-muted-foreground">
                {buildPitchText(activeCreator, lang)}
              </pre>
            </div>
          </aside>
        </div>
      )}

      <footer className="relative z-10 border-t border-border py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/70 pb-5 text-xs text-muted-foreground">
            <span className="font-bold text-foreground">
              {lang === "zh" ? "SEO 榜单 & 免费工具：" : "Free Directories & Tools:"}
            </span>
            <a
              href="/tools/youtube-outlier-calculator"
              className="font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
            >
              YouTube Outlier Calculator
            </a>
            <a href="/niches/ai-tech-tools" className="hover:text-foreground hover:underline">
              AI &amp; Tech Creators
            </a>
            <a href="/niches/beauty-skincare" className="hover:text-foreground hover:underline">
              Beauty &amp; Skincare
            </a>
            <a href="/niches/food-cooking" className="hover:text-foreground hover:underline">
              Food &amp; Cooking
            </a>
            <a href="/niches/fitness-running" className="hover:text-foreground hover:underline">
              Fitness &amp; Running
            </a>
            <a href="/niches/fashion-try-on" className="hover:text-foreground hover:underline">
              Fashion &amp; Try-On
            </a>
            <a href="/niches/home-desk-setup" className="hover:text-foreground hover:underline">
              Home &amp; Desk Setup
            </a>
            <a href="/niches/personal-finance" className="hover:text-foreground hover:underline">
              Personal Finance
            </a>
            <a href="/niches/indie-dev-saas" className="hover:text-foreground hover:underline">
              Indie Dev &amp; SaaS
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-500" />
              {t.footerCopy}
            </span>
            <div className="flex items-center gap-5">
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="font-mono hover:text-foreground">
                sitemap.xml
              </a>
              <a href="/llms.txt" target="_blank" rel="noreferrer" className="font-mono hover:text-foreground">
                llms.txt
              </a>
              <a href="/api/health" target="_blank" rel="noreferrer" className="font-mono hover:text-foreground">
                /api/health
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
