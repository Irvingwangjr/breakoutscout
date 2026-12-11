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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
    dailyPill: "Daily Automated YouTube Radar",
    heroTitle: "Spot 3k–120k rising YouTube creators before agencies sign them.",
    heroSub:
      "Updated daily via YouTube Data API v3. Browse 100% free: cover thumbnails, 12-video view trajectories, exact Outlier Scores (views ÷ same-format median), unsigned signals, and 5 free sample direct emails.",
    sourceAll: "YouTube Global",
    sourceYT: "YouTube Global",
    sourceBili: "Bilibili",
    statTop: "Ranked Today",
    statUnsigned: "Unsigned Signals",
    statEmails: "Public Emails",
    statMax: "Top Multiple",
    top30: "Top 30",
    topAll: "Show All",
    viewWall: "Video Wall",
    viewTable: "Ranked Table",
    searchPlaceholder: "Search creator, title, niche, or hook…",
    allNiches: "All Niches",
    allFormats: "All Formats",
    regionAll: "All Regions",
    regionTier1: "Tier-1 (US·UK·CA·AU)",
    sortOutlier: "Multiple ↓",
    sortViews: "Views ↓",
    sortSubs: "Smallest Subs ↑",
    unsignedOnly: "Unsigned Only",
    emailOnly: "Has Email",
    freeCsv: "Free Top 10 CSV",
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
    pricingEyebrow: "100% Free to Browse · Pay Only to Unlock All Direct Emails & CSV",
    pricingTitle: "Browse Today's Radar free. Unlock all unmasked emails from $9.",
    freeName: "Daily Radar Free",
    freePrice: "$0",
    freeUnit: "/ forever",
    freeDesc: "Full YouTube + Bilibili visual wall, 12-video charts & 5 sample direct emails.",
    freeBullets: [
      "Browse all YouTube + Bilibili rising creators free",
      "12-video views chart & Bilibili coin/fav metrics",
      "5 unmasked sample business emails to verify quality",
      "Free Top 10 sample CSV download",
    ],
    packName: "Today's Full Email Pack",
    packPrice: "$9",
    packUnit: "one-time",
    packDesc: "No subscription. Grab today's full unmasked CSV & emails once.",
    packBullets: [
      "Unlock all unmasked public emails in today's snapshot",
      "Full YouTube + Bilibili CSV export with metrics",
      "Zero recurring billing",
    ],
    proName: "Early Bird Pro",
    proBadge: "Best Value",
    proPrice: "$19",
    proUnit: "/ month",
    proDesc: "For solo founders, UGC scouts, and agencies running outreach every week.",
    proBullets: [
      "Daily automated Top 100 CSV + all unmasked emails",
      "Daily morning email digest of new 10×+ breakouts",
      "Sellbird / CRM-ready outreach & pitch columns",
      "Priority access as TikTok & IG Reels roll out",
    ],
    ctaCheckout: "Unlock via Creem",
    ctaBusy: "Opening checkout…",
    footerCopy: "BreakoutScout · Daily YouTube + Bilibili Radar · Updated 06:00 UTC",
  },
  zh: {
    dailyPill: "每日爆款选题与黑马雷达",
    heroTitle: "今日 B站 + YouTube 小号爆款选题与黑马雷达。",
    heroSub:
      "每天定时自动抓取：追踪 B站低粉百万播放黑马（含 AI 短剧风口与三连含金量）与 YouTube 全球爆款（全量中文译题 + 12 期走势图），全站 100% 免费畅刷。",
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
    freeCsv: "免费领 10 条样本 CSV",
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
    pricingEyebrow: "全站免费浏览 · 仅对全量直连邮箱与批量 CSV 收费",
    pricingTitle: "每天免费逛完双平台黑马墙，$9 起解锁全量公开邮箱与 CSV。",
    freeName: "每日双平台免费版",
    freePrice: "$0",
    freeUnit: "/ 永久免费",
    freeDesc: "无登录墙、无封面遮挡，免费看走势图 + 前 5 条样本直连邮箱验货。",
    freeBullets: [
      "YouTube 中文译题 + B站黑马全量封面墙免费刷",
      "YouTube 12 期播放走势图 + B站投币收藏含金量",
      "开放前 5 条明文商务邮箱供验货",
      "免费下载 Top 10 样本 CSV",
    ],
    packName: "单期全量邮箱包",
    packPrice: "$9",
    packUnit: "一次性买断",
    packDesc: "不想办月卡？$9 一次性打包带走今天全量未打码邮箱 CSV。",
    packBullets: [
      "立即解锁本期全部未打码公开商务邮箱",
      "完整双平台数据、中文译题与爆款指标 CSV",
      "零自动续费，按需单次购买",
    ],
    proName: "早鸟创始 Pro",
    proBadge: "最划算",
    proPrice: "$19",
    proUnit: "/ 月",
    proDesc: "适合持续建联的出海独立开发、MCN 与 UGC 增长团队。",
    proBullets: [
      "每天自动解锁全量未打码邮箱 + 完整 CSV 导出",
      "每日早间 10×+ 新星爆款邮件预警推送",
      "自带 Sellbird / CRM 建联与话术标准列",
      "优先解锁后续 TikTok & IG Reels 雷达",
    ],
    ctaCheckout: "Creem 安全开通",
    ctaBusy: "正在创建结账…",
    footerCopy: "BreakoutScout · YouTube + B站每日 06:00 UTC 自动刷新 · 100% 公域合规分析",
  },
};

export function BreakoutScoutApp({
  youtube,
  bilibili,
}: {
  youtube: CreatorSnapshot;
  bilibili: CreatorSnapshot;
}) {
  const [lang, setLang] = useState<Lang>("zh");
  const [isDark, setIsDark] = useState(false);
  const [source, setSource] = useState<SourceMode>("bilibili");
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
  const [checkoutBusy, setCheckoutBusy] = useState<string | null>(null);

  const t = COPY[lang];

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
    if (next === "bilibili") setRegionMode("all");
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

  const scopedCreators = useMemo(
    () => (scope === "top30" ? sourcePool.slice(0, 30) : sourcePool),
    [sourcePool, scope]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = scopedCreators.filter((c) => {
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
  }, [scopedCreators, lang, selectedNiche, selectedFormat, regionMode, sortMode, unsignedOnly, emailOnly, minOutlier, query]);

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

  const downloadSampleCsv = () => {
    const sample = sourcePool.slice(0, 10);
    trackEvent("sample_csv_downloaded", { source, count: sample.length });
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
      "PublicEmail",
      "TitleZH",
      "TitleOriginal",
      "ChannelURL",
      "VideoURL",
    ];
    const rows = sample.map((r) => [
      r.rank,
      r.platform,
      `"${r.name.replace(/"/g, '""')}"`,
      `"${r.nicheZh || r.niche}"`,
      r.format,
      r.country,
      r.subscribers,
      r.breakoutViews,
      `${r.outlierScore}x`,
      `${r.engagementRate}%`,
      r.agencyStatus,
      r.emailMasked ? "" : r.publicEmail || "",
      `"${(r.breakoutVideo.titleZh || r.breakoutVideo.title).replace(/"/g, '""')}"`,
      `"${r.breakoutVideo.title.replace(/"/g, '""')}"`,
      r.channelUrl,
      r.breakoutVideo.url,
    ]);
    const csv = ["\ufeff" + header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `breakoutscout_${source}_top10_sample_${youtube.editionDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const startCheckout = async (plan: "early_pro" | "full_csv_pack") => {
    trackEvent("checkout_started", { plan, lang, source });
    setCheckoutBusy(plan);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json()) as { checkoutUrl?: string };
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
    } finally {
      setCheckoutBusy(null);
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
              onClick={downloadSampleCsv}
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
                if (next === "en") setSource("youtube");
                trackEvent("lang_switched", { lang: next });
              }}
            >
              {lang === "zh" ? "EN (US/EU B2B)" : "中文选题版"}
            </Button>
            <Button
              size="sm"
              className="rounded-full text-xs font-bold"
              render={<a href="#pricing" />}
            >
              {lang === "zh" ? "解锁邮箱 $9起" : "Unlock $9"}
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
              { label: t.statEmails, val: String(activeStats.emails), cls: "text-sky-600 dark:text-sky-400" },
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
                            {lang === "zh" && c.hookArchetypeZh ? c.hookArchetypeZh : c.hookArchetype}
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
                    <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-foreground">
                      {lang === "zh" ? "看档案" : "Dossier"}
                      <ArrowUpRight className="size-3.5" />
                    </span>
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

        {/* Expand Button when in Top 30 */}
        {scope === "top30" && sourcePool.length > 30 && (
          <div className="mt-8 text-center">
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="rounded-full px-8 font-bold"
              onClick={() => setScope("all")}
            >
              {lang === "zh"
                ? `展开当前平台全部 ${sourcePool.length} 位黑马（免费）`
                : `Show All ${sourcePool.length} Rising Creators (Free)`}
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        )}

        {/* Early-Bird Pricing */}
        <section id="pricing" className="mt-20 scroll-mt-24 border-t border-border pt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              {t.pricingEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-foreground sm:text-4xl">
              {t.pricingTitle}
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Card className="flex flex-col justify-between border-border bg-card">
              <CardHeader>
                <CardTitle className="text-base">{t.freeName}</CardTitle>
                <div className="flex items-baseline gap-1.5 pt-2">
                  <span className="font-mono text-4xl font-extrabold">{t.freePrice}</span>
                  <span className="text-xs text-muted-foreground">{t.freeUnit}</span>
                </div>
                <CardDescription className="pt-2 text-xs">{t.freeDesc}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-xs text-foreground/85">
                <Separator className="mb-1" />
                {t.freeBullets.map((b) => (
                  <div key={b} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                    <span>{b}</span>
                  </div>
                ))}
              </CardContent>
              <CardFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-10 w-full rounded-full font-semibold"
                  onClick={downloadSampleCsv}
                >
                  <Download data-icon="inline-start" />
                  {t.freeCsv}
                </Button>
              </CardFooter>
            </Card>

            {/* $9 One-Time Pack */}
            <Card className="flex flex-col justify-between border-border bg-card">
              <CardHeader>
                <CardTitle className="text-base">{t.packName}</CardTitle>
                <div className="flex items-baseline gap-1.5 pt-2">
                  <span className="font-mono text-4xl font-extrabold">{t.packPrice}</span>
                  <span className="text-xs text-muted-foreground">{t.packUnit}</span>
                </div>
                <CardDescription className="pt-2 text-xs">{t.packDesc}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-xs text-foreground/85">
                <Separator className="mb-1" />
                {t.packBullets.map((b) => (
                  <div key={b} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-orange-500" />
                    <span>{b}</span>
                  </div>
                ))}
              </CardContent>
              <CardFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-10 w-full rounded-full font-semibold"
                  disabled={checkoutBusy !== null}
                  onClick={() => startCheckout("full_csv_pack")}
                >
                  {checkoutBusy === "full_csv_pack" ? t.ctaBusy : t.ctaCheckout}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>

            {/* $19/mo Early Bird Pro */}
            <Card className="flex flex-col justify-between border-emerald-500/45 bg-gradient-to-b from-emerald-50/75 to-white shadow-lg shadow-emerald-500/10 dark:from-emerald-950/35 dark:to-[#101522]">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{t.proName}</CardTitle>
                  <Badge className="border border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200">
                    <Sparkles className="mr-1 size-3" />
                    {t.proBadge}
                  </Badge>
                </div>
                <div className="flex items-baseline gap-1.5 pt-2">
                  <span className="font-mono text-4xl font-extrabold">{t.proPrice}</span>
                  <span className="text-xs text-muted-foreground">{t.proUnit}</span>
                </div>
                <CardDescription className="pt-2 text-xs">{t.proDesc}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-xs text-foreground/85">
                <Separator className="mb-1" />
                {t.proBullets.map((b) => (
                  <div key={b} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                    <span>{b}</span>
                  </div>
                ))}
              </CardContent>
              <CardFooter className="pt-2">
                <Button
                  type="button"
                  size="lg"
                  className="h-10 w-full rounded-full font-bold"
                  disabled={checkoutBusy !== null}
                  onClick={() => startCheckout("early_pro")}
                >
                  {checkoutBusy === "early_pro" ? t.ctaBusy : t.ctaCheckout}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>
          </div>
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
                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "Subs", val: fmtNum(activeCreator.subscribers) },
                    { label: "Median", val: fmtNum(activeCreator.medianViews) },
                    { label: "Breakout", val: fmtNum(activeCreator.breakoutViews) },
                    { label: "Eng %", val: `${activeCreator.engagementRate}%` },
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
                              title={`${pt.title} — ${fmtNum(pt.views)} views`}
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
              {activeCreator.publicEmail && !activeCreator.emailMasked ? (
                <a
                  href={`mailto:${activeCreator.publicEmail}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-3.5 py-2 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <Mail className="size-3.5" />
                  {activeCreator.publicEmail}
                </a>
              ) : activeCreator.emailMasked ? (
                <a
                  href="#pricing"
                  onClick={() => setActiveCreator(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/12 px-3.5 py-2 font-mono text-xs font-semibold text-amber-800 dark:text-amber-200"
                >
                  <Mail className="size-3.5" />
                  {activeCreator.publicEmail} · {lang === "zh" ? "$9 起解锁全量邮箱" : "Unlock from $9"}
                </a>
              ) : null}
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

      <footer className="relative z-10 border-t border-border py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-muted-foreground sm:px-8">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-emerald-500" />
            {t.footerCopy}
          </span>
          <div className="flex items-center gap-5">
            <a href="/llms.txt" target="_blank" rel="noreferrer" className="font-mono hover:text-foreground">
              llms.txt
            </a>
            <a href="/api/health" target="_blank" rel="noreferrer" className="font-mono hover:text-foreground">
              /api/health
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
