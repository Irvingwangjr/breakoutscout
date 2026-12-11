"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  Flame,
  LayoutGrid,
  ListOrdered,
  Mail,
  Moon,
  Play,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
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
type ViewMode = "grid" | "table";
type ScopeMode = "top30" | "top100";
type RegionMode = "all" | "tier1";
type SortMode = "outlier" | "views" | "subs_asc";

const TIER1_COUNTRIES = new Set(["US", "GB", "CA", "AU", "NZ", "IE", "DE", "FR", "NL", "SE"]);

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function buildPitchEmail(c: CreatorRecord): string {
  return `Subject: Loved your "${c.breakoutVideo.title.slice(0, 48)}" video — quick collab idea

Hey ${c.name},

Just saw your video "${c.breakoutVideo.title}" hit ${fmtNum(c.breakoutViews)} views (${c.outlierScore}x your usual average) — the ${c.hookArchetype.toLowerCase()} framing really stood out.

We're partnering with rising ${c.niche} creators this month for a straightforward paid integration (no agency middleman, fast turnaround). Would you be open to a quick 2-line brief and your current rate card?

Best,
[Your Name]`;
}

const COPY = {
  en: {
    dailyPill: "Daily Automated Edition",
    heroTitle: "Today's Top 100 Rising Creators & Viral Outliers.",
    heroSub:
      "Updated automatically every day via YouTube Data API v3. Browse 100% free: real cover thumbnails, 12-video view trajectories, unsigned signals, and 1-click outreach pitches across 8 niches.",
    statTop: "Today's Ranked",
    statUnsigned: "Unsigned Signals",
    statEmails: "Public Emails",
    statMax: "Top Outlier",
    trendsLabel: "Today's Winning Hook Formulas (click to filter):",
    top30: "Daily Top 30",
    top100: "All Top 100",
    viewWall: "Video Wall",
    viewTable: "Ranked Table",
    searchPlaceholder: "Search creator, video title, niche, or hook…",
    allNiches: "All 8 Niches",
    allFormats: "All Formats",
    unsignedOnly: "Unsigned Only",
    emailOnly: "Has Email",
    freeCsv: "Free Top 30 CSV",
    clickInspect: "Click any card for 12-video chart & pitch email",
    statusDirect: "Unsigned · Direct",
    statusLikely: "Likely Unsigned",
    statusManaged: "Agency / Custom Domain",
    regionAll: "All Regions",
    regionTier1: "Tier-1 (US·UK·CA·AU)",
    sortOutlier: "Outlier ↓",
    sortViews: "Views ↓",
    sortSubs: "Smallest Subs ↑",
    drawerChartTitle: "Last 12 Uploads Trajectory (Outlier vs Median)",
    drawerHookTitle: "Why It Broke Out",
    drawerPitchTitle: "1-Click Personalized Cold Pitch",
    copyPitch: "Copy Pitch Email",
    copied: "Copied!",
    openVideo: "Watch Breakout Video",
    openChannel: "Open Channel",
    pricingEyebrow: "100% Free to Browse · Early-Bird Pricing for Bulk Outreach",
    pricingTitle: "Browse Today's Top 100 free forever. Pay only if you export in bulk.",
    freeName: "Daily Top 100 Free",
    freePrice: "$0",
    freeUnit: "/ forever",
    freeDesc: "Full daily visual wall, 12-video trajectory charts, hook trends & Top 30 CSV.",
    freeBullets: [
      "Browse all 100 daily rising creators free (zero blur)",
      "12-video views chart & hook teardown on every card",
      "1-click personalized cold pitch generator",
      "Free daily Top 30 sample CSV download",
    ],
    proName: "Early Bird Pro",
    proBadge: "Founding Rate",
    proPrice: "$9",
    proUnit: "/ month",
    proDesc: "For solo founders, UGC scouts, and marketers running daily outreach.",
    proBullets: [
      "Full Top 100 daily CSV + all public business emails",
      "Daily morning email digest of new 10×+ breakouts",
      "Sellbird / CRM-ready outreach columns",
      "Priority access as TikTok & IG Reels roll out",
    ],
    packName: "Today's Full CSV Pack",
    packPrice: "$19",
    packUnit: "one-time",
    packDesc: "No subscription. Grab today's complete 100-creator outreach sheet once.",
    packBullets: [
      "Instant download of all 100 creators & emails",
      "Includes 12-video metrics & pitch columns",
      "Zero recurring billing",
    ],
    ctaCheckout: "Unlock via Creem",
    ctaBusy: "Opening checkout…",
    footerCopy: "BreakoutScout · Daily Automated Public Social Radar · Updated 06:00 UTC",
  },
  zh: {
    dailyPill: "每日自动更新榜单",
    heroTitle: "今日 Top 100 飙升新人与超额爆款雷达。",
    heroSub:
      "每天定时由 GitHub Actions 自动抓取 8 大赛道真实公域数据。全站 100 位达人封面墙、近 12 期播放走势图、未签约信号与建联话术 100% 免费畅刷。",
    statTop: "今日入榜",
    statUnsigned: "疑似未签约",
    statEmails: "公开商务邮箱",
    statMax: "最高爆款倍数",
    trendsLabel: "今日最容易起飞的爆款标题公式（点击筛选）：",
    top30: "精选 Top 30",
    top100: "全量 Top 100",
    viewWall: "爆款封面墙",
    viewTable: "排行榜表格",
    searchPlaceholder: "搜达人名、爆款标题、赛道或钩子…",
    allNiches: "全部 8 赛道",
    allFormats: "全部形态",
    unsignedOnly: "仅未签约",
    emailOnly: "有公开邮箱",
    freeCsv: "免费领 Top 30 CSV",
    clickInspect: "点击任意卡片查看近 12 条播放走势图 + 一键复制建联邮件",
    statusDirect: "未签约 · 直连",
    statusLikely: "大概率独立",
    statusManaged: "机构 / 企业域名",
    regionAll: "全部地区",
    regionTier1: "欧美 Tier-1",
    sortOutlier: "爆款倍数 ↓",
    sortViews: "播放量 ↓",
    sortSubs: "小号优先 ↑",
    drawerChartTitle: "近 12 条视频播放量走势（橙色为爆款异动）",
    drawerHookTitle: "爆款钩子拆解",
    drawerPitchTitle: "一键复制定制建联邮件（可直贴 Gmail / Sellbird）",
    copyPitch: "复制建联邮件",
    copied: "已复制！",
    openVideo: "观看原爆款视频",
    openChannel: "打开频道主页",
    pricingEyebrow: "全站免费浏览 · 极低门槛早鸟价（仅对批量导出收费）",
    pricingTitle: "每天免费刷完 Top 100，真需要批量导出全库邮箱再花小钱。",
    freeName: "每日 Top 100 免费版",
    freePrice: "$0",
    freeUnit: "/ 永久免费",
    freeDesc: "无打码、无登录墙，每天免费逛完 100 个真实爆款与走势图。",
    freeBullets: [
      "100 位每日飙升达人全量免费看（不模糊）",
      "每位达人近 12 期播放走势柱状图 + 爆款拆解",
      "一键生成定制英文建联冷邮件",
      "免费下载每日 Top 30 样本 CSV",
    ],
    proName: "早鸟创始 Pro",
    proBadge: "早鸟低价",
    proPrice: "$9",
    proUnit: "/ 月",
    proDesc: "适合出海独立开发、UGC 增长与星探，一杯咖啡价搞定每日线索。",
    proBullets: [
      "每日 Top 100 完整 CSV + 全量公开邮箱一键导出",
      "每日早间新星 10× 爆款邮件推送",
      "自带 Sellbird / CRM 建联标准字段",
      "优先解锁后续 TikTok & IG Reels 雷达",
    ],
    packName: "单期全量邮箱包",
    packPrice: "$19",
    packUnit: "一次性买断",
    packDesc: "不想办月卡？一次性直接打包下载今天完整 100 位达人建联表。",
    packBullets: [
      "立即获取今日 100 位完整数据与公开邮箱",
      "附带爆款倍数、走势指标与建联话术列",
      "无任何自动续费",
    ],
    ctaCheckout: "Creem 安全开通",
    ctaBusy: "正在创建结账…",
    footerCopy: "BreakoutScout · 每日 06:00 UTC 自动刷新 · 100% 公域合规分析",
  },
};

export function BreakoutScoutApp({ snapshot }: { snapshot: CreatorSnapshot }) {
  const [lang, setLang] = useState<Lang>("zh");
  const [isDark, setIsDark] = useState(false);
  const [scope, setScope] = useState<ScopeMode>("top30");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedNiche, setSelectedNiche] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<string>("ALL");
  const [selectedHook, setSelectedHook] = useState<string>("ALL");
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

  const scopedCreators = useMemo(
    () => (scope === "top30" ? snapshot.creators.slice(0, 30) : snapshot.creators),
    [snapshot.creators, scope]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = scopedCreators.filter((c) => {
      if (selectedNiche !== "ALL" && c.niche !== selectedNiche) return false;
      if (selectedFormat !== "ALL" && c.format !== selectedFormat) return false;
      if (selectedHook !== "ALL" && c.hookArchetype !== selectedHook) return false;
      if (regionMode === "tier1" && !TIER1_COUNTRIES.has(c.country)) return false;
      if (unsignedOnly && c.agencyStatus === "managed") return false;
      if (emailOnly && !c.publicEmail) return false;
      if (minOutlier > 0 && c.outlierScore < minOutlier) return false;
      if (q) {
        const hay = `${c.name} ${c.handle} ${c.niche} ${c.breakoutVideo.title} ${c.hookArchetype}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortMode === "views") return b.breakoutViews - a.breakoutViews;
      if (sortMode === "subs_asc") return a.subscribers - b.subscribers;
      return b.outlierScore - a.outlierScore || b.breakoutViews - a.breakoutViews;
    });
  }, [scopedCreators, selectedNiche, selectedFormat, selectedHook, regionMode, sortMode, unsignedOnly, emailOnly, minOutlier, query]);

  const openDossier = (c: CreatorRecord) => {
    setActiveCreator(c);
    setCopiedPitch(false);
    trackEvent("dossier_opened", { rank: c.rank, niche: c.niche, outlier: c.outlierScore });
  };

  const copyPitch = async (c: CreatorRecord) => {
    try {
      await navigator.clipboard.writeText(buildPitchEmail(c));
      setCopiedPitch(true);
      trackEvent("pitch_email_copied", { rank: c.rank, niche: c.niche });
      setTimeout(() => setCopiedPitch(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadTop30Csv = () => {
    const sample = snapshot.creators.slice(0, 30);
    trackEvent("sample_csv_downloaded", { count: sample.length });
    const header = [
      "Rank",
      "Name",
      "Handle",
      "Niche",
      "Format",
      "Country",
      "Subscribers",
      "MedianViews",
      "BreakoutViews",
      "OutlierScore",
      "EngagementRate",
      "AgencyStatus",
      "PublicEmail",
      "BreakoutTitle",
      "ChannelURL",
      "VideoURL",
    ];
    const rows = sample.map((r) => [
      r.rank,
      `"${r.name.replace(/"/g, '""')}"`,
      r.handle,
      `"${r.niche}"`,
      r.format,
      r.country,
      r.subscribers,
      r.medianViews,
      r.breakoutViews,
      `${r.outlierScore}x`,
      `${r.engagementRate}%`,
      r.agencyStatus,
      r.publicEmail || "",
      `"${r.breakoutVideo.title.replace(/"/g, '""')}"`,
      r.channelUrl,
      r.breakoutVideo.url,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `breakoutscout_daily_top30_${snapshot.editionDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const startCheckout = async (plan: "early_pro" | "full_csv_pack") => {
    trackEvent("checkout_started", { plan, lang });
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

  return (
    <div className="relative min-h-screen">
      {/* Warm Editorial Ambient Wash */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-orange-400/10 blur-3xl dark:bg-orange-500/10" />
        <div className="absolute -right-24 top-8 h-[24rem] w-[24rem] rounded-full bg-emerald-400/10 blur-3xl dark:bg-emerald-500/10" />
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
              {snapshot.editionDate} · Top {snapshot.totalCreators}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden rounded-full text-xs font-semibold md:inline-flex"
              onClick={downloadTop30Csv}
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
                trackEvent("lang_switched", { lang: next });
              }}
            >
              {lang === "zh" ? "EN" : "中文"}
            </Button>
            <Button
              size="sm"
              className="rounded-full text-xs font-bold"
              render={<a href="#pricing" />}
            >
              Pro $9/mo
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-7 sm:px-8">
        {/* Compact Product-First Masthead */}
        <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-0.5 text-xs font-semibold text-orange-700 dark:text-orange-300">
              <Flame className="size-3.5" />
              {t.dailyPill} · {snapshot.editionDate}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-4xl lg:text-[2.75rem]">
              {t.heroTitle}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t.heroSub}
            </p>
          </div>

          {/* Inline Compact KPI Strip */}
          <div className="grid shrink-0 grid-cols-4 gap-2.5">
            {[
              { label: t.statTop, val: String(snapshot.totalCreators), cls: "text-foreground" },
              { label: t.statUnsigned, val: String(snapshot.unsignedCount), cls: "text-emerald-600 dark:text-emerald-400" },
              { label: t.statEmails, val: String(snapshot.directEmailCount), cls: "text-sky-600 dark:text-sky-400" },
              { label: t.statMax, val: `${snapshot.maxOutlier}×`, cls: "text-orange-600 dark:text-orange-400" },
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

        {/* Daily Winning Hook Formulas Strip (Interactive Filter!) */}
        {snapshot.hookTrends && snapshot.hookTrends.length > 0 && (
          <section className="mt-6 rounded-2xl border border-border bg-card/85 p-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Sparkles className="size-3.5 text-orange-500" />
                {t.trendsLabel}
              </span>
              {snapshot.hookTrends.slice(0, 5).map((ht) => {
                const active = selectedHook === ht.archetype;
                return (
                  <button
                    key={ht.archetype}
                    type="button"
                    onClick={() => setSelectedHook(active ? "ALL" : ht.archetype)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                      active
                        ? "border-orange-500 bg-orange-500 text-white"
                        : "border-border bg-background text-foreground hover:border-orange-400/60"
                    }`}
                  >
                    <span>{ht.archetype}</span>
                    <span className={`font-mono text-[11px] ${active ? "text-orange-100" : "text-orange-600 dark:text-orange-400"}`}>
                      avg {ht.avgOutlier}×
                    </span>
                    <span className="text-[10px] opacity-65">({ht.count})</span>
                  </button>
                );
              })}
              {selectedHook !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setSelectedHook("ALL")}
                  className="text-xs font-medium text-muted-foreground underline hover:text-foreground"
                >
                  Clear
                </button>
              )}
            </div>
          </section>
        )}

        {/* Sticky Filter & View Bar (Top 30 / Top 100 + Video Wall / Ranked Table) */}
        <section className="mt-5 rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Scope Toggle: Daily Top 30 vs All Top 100 */}
            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-full border border-border bg-muted p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setScope("top30");
                    trackEvent("view_switched", { scope: "top30" });
                  }}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                    scope === "top30"
                      ? "bg-foreground text-background shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.top30}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScope("top100");
                    trackEvent("view_switched", { scope: "top100" });
                  }}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                    scope === "top100"
                      ? "bg-foreground text-background shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.top100} ({snapshot.totalCreators})
                </button>
              </div>

              {/* View Mode: Video Wall vs Table */}
              <div className="inline-flex rounded-full border border-border bg-muted p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    viewMode === "grid"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <LayoutGrid className="size-3.5" />
                  {t.viewWall}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    viewMode === "table"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ListOrdered className="size-3.5" />
                  {t.viewTable}
                </button>
              </div>
            </div>

            {/* Search + Quick Filters */}
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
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

              {["ALL", "Shorts", "Long-Form"].map((fmt) => (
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

              {[0, 3, 5, 10].map((m) => (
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
          </div>

          {/* 8 Niche Pills Row */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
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
            {snapshot.niches.map((niche) => (
              <button
                key={niche}
                type="button"
                onClick={() => {
                  setSelectedNiche(niche);
                  trackEvent("niche_filtered", { niche });
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  selectedNiche === niche
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {niche}
              </button>
            ))}
            <span className="ml-auto hidden text-[11px] text-muted-foreground lg:inline">
              {t.clickInspect} · Showing <strong>{filtered.length}</strong>
            </span>
          </div>
        </section>

        {/* MAIN VISUAL VIDEO WALL (DEFAULT) OR RANKED TABLE */}
        {viewMode === "grid" ? (
          <section className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => {
              const hist = c.recentHistory?.slice(-8) ?? [];
              const maxV = Math.max(...hist.map((h) => h.views), 1);

              return (
                <article
                  key={c.id}
                  onClick={() => openDossier(c)}
                  className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg"
                >
                  {/* Video Cover Thumbnail */}
                  <div>
                    <div className="relative aspect-video overflow-hidden bg-slate-900">
                      {c.breakoutVideo.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={c.breakoutVideo.thumbnail}
                          alt={c.breakoutVideo.title}
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

                      {/* Rank + Format Pill */}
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
                        <span className="rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-md">
                          {c.format}
                        </span>
                      </div>

                      {/* Outlier Flame Badge */}
                      <span
                        className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-extrabold text-white shadow-md ${
                          c.outlierScore >= 10 ? "bg-orange-600" : "bg-amber-600"
                        }`}
                      >
                        <Flame className="size-3" />
                        {c.outlierScore}×
                      </span>

                      {/* Bottom overlay stats on thumbnail */}
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-white">
                        <span className="font-bold">
                          {fmtNum(c.breakoutViews)} views
                          <span className="ml-1 font-normal text-white/75">
                            (med {fmtNum(c.medianViews)})
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[10px]">
                          <BarChart3 className="size-3 text-orange-300" />
                          12-vid chart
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
                              src={c.avatar}
                              alt={c.name}
                              width={28}
                              height={28}
                              className="size-7 shrink-0 rounded-full border border-border object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-foreground">
                              {c.name}
                            </div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {fmtNum(c.subscribers)} subs · {c.niche} · {c.country}
                            </div>
                          </div>
                        </div>
                        {renderStatusPill(c.agencyStatus)}
                      </div>

                      <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                        {c.breakoutVideo.title}
                      </h3>

                      {/* Inline Mini Sparkline of Last 8 Uploads */}
                      {hist.length > 0 && (
                        <div className="mt-3 flex items-end gap-1 rounded-xl border border-border/70 bg-muted/35 px-2.5 py-2">
                          <div className="flex h-8 flex-1 items-end gap-1">
                            {hist.map((pt) => {
                              const pct = Math.max(12, Math.round((pt.views / maxV) * 100));
                              return (
                                <div
                                  key={pt.id}
                                  className="flex h-full flex-1 items-end"
                                  title={`${pt.title} (${fmtNum(pt.views)})`}
                                >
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
                            {c.hookArchetype}
                          </span>
                        </div>
                      )}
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
                        {c.engagementRate}% eng · {c.breakoutVideo.publishedAt}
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
          /* RANKED TABLE VIEW (#1 - #100) */
          <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Subs</th>
                    <th className="px-4 py-3">Outlier</th>
                    <th className="px-4 py-3">Breakout Video</th>
                    <th className="px-4 py-3">Signal</th>
                    <th className="px-4 py-3">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => openDossier(c)}
                      className="cursor-pointer transition-colors hover:bg-muted/35"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold text-muted-foreground">
                        #{c.rank}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {c.avatar && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={c.avatar}
                              alt={c.name}
                              width={32}
                              height={32}
                              className="size-8 rounded-full border border-border object-cover"
                            />
                          )}
                          <div>
                            <div className="font-semibold text-foreground">{c.name}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {c.niche} · {c.format} · {c.country}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <div className="font-bold">{fmtNum(c.subscribers)}</div>
                        <div className="text-[10px] text-muted-foreground">
                          med {fmtNum(c.medianViews)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-0.5 font-mono text-xs font-extrabold text-orange-700 dark:text-orange-300">
                          <Flame className="size-3" />
                          {c.outlierScore}×
                        </span>
                      </td>
                      <td className="max-w-[320px] px-4 py-3">
                        <div className="line-clamp-1 font-medium text-foreground">
                          {c.breakoutVideo.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {fmtNum(c.breakoutViews)} views · {c.hookArchetype}
                        </div>
                      </td>
                      <td className="px-4 py-3">{renderStatusPill(c.agencyStatus)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-emerald-700 dark:text-emerald-300">
                        {c.publicEmail || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Quick Expand Button when viewing Top 30 */}
        {scope === "top30" && snapshot.totalCreators > 30 && (
          <div className="mt-8 text-center">
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="rounded-full px-8 font-bold"
              onClick={() => {
                setScope("top100");
                trackEvent("view_switched", { scope: "top100_from_footer" });
              }}
            >
              {lang === "zh"
                ? `展开全部今日 Top ${snapshot.totalCreators}（免费）`
                : `Show All Today's Top ${snapshot.totalCreators} (Free)`}
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        )}

        {/* Honest Low-Friction Early-Bird Pricing */}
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
            {/* Free */}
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
                  onClick={downloadTop30Csv}
                >
                  <Download data-icon="inline-start" />
                  {t.freeCsv}
                </Button>
              </CardFooter>
            </Card>

            {/* Early Bird Pro $9/mo */}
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

            {/* One-Time $19 CSV Pack */}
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
          </div>
        </section>
      </main>

      {/* SLIDE-OVER CREATOR DOSSIER DRAWER (12-Video Chart + Tailored Pitch Generator) */}
      {activeCreator && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setActiveCreator(null)}
        >
          <aside
            className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {activeCreator.avatar && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeCreator.avatar}
                    alt={activeCreator.name}
                    className="size-12 rounded-full border border-border object-cover"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-foreground px-2 py-0.5 font-mono text-xs font-bold text-background">
                      #{activeCreator.rank}
                    </span>
                    <h2 className="text-lg font-extrabold text-foreground">
                      {activeCreator.name}
                    </h2>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{activeCreator.niche}</span>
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

            {/* Breakout Video Preview Card */}
            <a
              href={activeCreator.breakoutVideo.url}
              target="_blank"
              rel="noreferrer"
              className="group relative mt-5 block overflow-hidden rounded-2xl border border-border bg-slate-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeCreator.breakoutVideo.thumbnail}
                alt={activeCreator.breakoutVideo.title}
                className="aspect-video w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                <span className="flex size-12 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-lg">
                  <Play className="ml-0.5 size-5 fill-current" />
                </span>
              </div>
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-orange-600 px-3 py-1 font-mono text-xs font-extrabold text-white">
                <Flame className="size-3.5" />
                {activeCreator.outlierScore}× Outlier
              </span>
            </a>

            <h3 className="mt-3 text-base font-bold text-foreground">
              {activeCreator.breakoutVideo.title}
            </h3>

            {/* 4 Key Metrics */}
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

            {/* 12-Video Views Bar Chart */}
            {activeCreator.recentHistory && activeCreator.recentHistory.length > 0 && (
              <div className="mt-5 rounded-2xl border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                  <span>{t.drawerChartTitle}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    med {fmtNum(activeCreator.medianViews)}
                  </span>
                </div>
                <div className="mt-4 flex h-32 items-end gap-1.5">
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
                          className="group/bar relative flex h-full flex-1 flex-col items-center justify-end gap-1"
                          title={`${pt.title} — ${fmtNum(pt.views)} views (${pt.publishedAt})`}
                        >
                          <div
                            className={`w-full rounded-t-md transition-opacity ${
                              pt.isBreakout
                                ? "bg-gradient-to-t from-orange-600 to-amber-400 shadow-[0_0_16px_rgba(234,88,12,0.45)]"
                                : "bg-slate-400/50 hover:bg-slate-500/75 dark:bg-slate-600/70"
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

            {/* Hook Teardown */}
            <div className="mt-4 rounded-2xl border border-orange-500/25 bg-orange-500/[0.06] p-4">
              <div className="text-xs font-bold text-orange-700 dark:text-orange-300">
                {t.drawerHookTitle} · {activeCreator.hookArchetype}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-foreground/85">
                {activeCreator.hookInsight}
              </p>
            </div>

            {/* Direct Email + Action Links */}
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
                  {activeCreator.publicEmail} · Unlock $9/mo
                </a>
              ) : null}
            </div>

            {/* 1-Click Tailored Pitch Email Box */}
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
                  {copiedPitch ? <Check className="mr-1 size-3.5 text-emerald-500" /> : <Copy className="mr-1 size-3.5" />}
                  {copiedPitch ? t.copied : t.copyPitch}
                </Button>
              </div>
              <pre className="mt-2.5 whitespace-pre-wrap rounded-xl border border-border bg-background p-3 font-sans text-xs leading-relaxed text-muted-foreground">
                {buildPitchEmail(activeCreator)}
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
