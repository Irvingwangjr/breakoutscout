"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  ExternalLink,
  Flame,
  Lock,
  Mail,
  Moon,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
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

const FREE_LIMIT = 15;

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function maskEmail(email: string | null): string {
  if (!email) return "—";
  const [user, domain] = email.split("@");
  if (!domain) return "•••@•••";
  return `${user.slice(0, 2)}•••@${domain}`;
}

const COPY = {
  en: {
    badge: "Live Public Data · Updated from YouTube Data API v3",
    navRadar: "Live Radar",
    navHooks: "Breakout Hooks",
    navPricing: "Pricing",
    navCta: "Unlock Full Radar",
    heroTitle: "Spot 5k–85k rising creators\nbefore agencies sign them.",
    heroLead:
      "Enterprise tools charge $299/mo for static databases of maxed-out influencers. BreakoutScout scans public channels daily for 5x–50x Outlier videos, unsigned signals, and direct business emails—built for UGC agencies, MCNs, and DTC brands.",
    ctaPrimary: "Explore Live Top 15 Free",
    ctaSecondary: "Unlock Full CSV ($49/mo)",
    statTracked: "Rising Creators",
    statUnsigned: "Unsigned Signals",
    statEmails: "Public Emails Found",
    statMaxOutlier: "Top Outlier Multiple",
    radarTitle: "This Week's Rising Unsigned Radar",
    radarSub: "Top 15 unlocked free below. Upgrade to Scout Pro to unlock the full list, direct emails, and weekly automated alerts.",
    searchPlaceholder: "Search creator, video hook, or niche…",
    filterAll: "All Niches",
    filterUnsignedOnly: "Unsigned Only",
    filterEmailOnly: "Has Public Email",
    exportCsv: "Download Free Top 15 CSV",
    colCreator: "Creator",
    colSubs: "Subs",
    colOutlier: "Outlier Score",
    colBreakout: "Breakout Video & Hook",
    colStatus: "Agency Signal",
    colEmail: "Business Email",
    statusDirect: "Unsigned · Direct",
    statusLikely: "Likely Unsigned",
    statusManaged: "Managed / Agency",
    lockedBannerTitle: "more rising creators locked in this snapshot",
    lockedBannerSub:
      "Unlock all creators across 4 niches, unmasked business emails, weekly alerts, and TikTok/IG radar expansion.",
    unlockBtn: "Unlock Full Radar — $49/mo",
    hooksTitle: "Top 3 Viral Outlier Hook Teardowns",
    hooksSub: "Why these 5k–85k creators crushed their channel median views this month.",
    pricingEyebrow: "Built for Agency ROI · 6x Cheaper Than Modash / HypeAuditor",
    pricingTitle: "Sign one rising creator, pay for 5 years of BreakoutScout.",
    freeName: "Weekly Top 15",
    freePrice: "$0",
    freeUnit: "/ forever",
    freeDesc: "Verify data quality on real rising creators before spending a dollar.",
    freeBullets: [
      "Weekly Top 15 rising creators unlocked",
      "Real Outlier Score & engagement metrics",
      "Free sample CSV export (15 rows)",
    ],
    proName: "Scout Pro",
    proBadge: "Most Popular",
    proPrice: "$49",
    proUnit: "/ month",
    proDesc: "For indie MCNs, UGC agencies, and DTC growth leads scouting weekly.",
    proBullets: [
      "Full 100+ rising creator snapshot & filters",
      "Unmasked public business emails + full CSV export",
      "Unsigned/No-Agency detector & hook teardowns",
      "Weekly email radar digest every Monday",
    ],
    teamName: "Agency Team",
    teamPrice: "$149",
    teamUnit: "/ month",
    teamDesc: "For multi-scout talent agencies building outbound pipelines at scale.",
    teamBullets: [
      "Everything in Scout Pro + 5 team seats",
      "Custom niche watchlists & daily Slack/email alerts",
      "Priority TikTok & Instagram Reels radar access",
      "Sellbird / HubSpot ready outreach CSV columns",
    ],
    checkoutCta: "Start with Creem Checkout",
    checkoutBusy: "Opening checkout…",
    footerCopy: "BreakoutScout · 100% Public Social Analytics · Zero Adult Content",
  },
  zh: {
    badge: "真实公域快照 · 实时采自 YouTube Data API v3",
    navRadar: "实时新人榜",
    navHooks: "爆款 Hook 拆解",
    navPricing: "方案定价",
    navCta: "解锁全量雷达",
    heroTitle: "在大机构签走之前，\n提前锁定 5k–85k 飙升潜力新人。",
    heroLead:
      "大厂达人库动辄 $299/月 却只适合查存量头部网红。BreakoutScout 专盯 5k–85k 上升期创作者，实时计算爆款倍数（Outlier Score）、自动识别未签约信号并提取公开商务邮箱——专为出海品牌、UGC 代理商和 MCN 打造。",
    ctaPrimary: "免费查看本周 Top 15",
    ctaSecondary: "解锁全量库 & CSV（$49/月）",
    statTracked: "本期入榜新人",
    statUnsigned: "疑似未签约",
    statEmails: "提取公开邮箱",
    statMaxOutlier: "最高爆款倍数",
    radarTitle: "本周飙升未签约达人雷达",
    radarSub: "前 15 条全量免费开放验证数据质量；升级 Scout Pro 解锁全量榜单、直连邮箱、导出完整 CSV 与每周自动推送。",
    searchPlaceholder: "搜索达人名称、爆款标题或赛道…",
    filterAll: "全部赛道",
    filterUnsignedOnly: "仅看未签约",
    filterEmailOnly: "仅看有邮箱",
    exportCsv: "免费导出 Top 15 样本 CSV",
    colCreator: "创作者",
    colSubs: "粉丝数",
    colOutlier: "爆款倍数",
    colBreakout: "代表爆款视频 & 钩子套路",
    colStatus: "签约状态信号",
    colEmail: "公开商务邮箱",
    statusDirect: "未签约 · 直连",
    statusLikely: "大概率独立",
    statusManaged: "疑似已签约",
    lockedBannerTitle: "位飙升潜力新人已就绪，升级即可解锁",
    lockedBannerSub:
      "解锁 4 大赛道全量数据、未打码商务邮箱、每周自动新星预警与 TikTok/IG 跨平台拓展。",
    unlockBtn: "解锁全量雷达 — $49/月",
    hooksTitle: "本期 Top 3 超额爆款（Outlier）钩子拆解",
    hooksSub: "看看这 3 位中小粉达人是怎么用单条视频打穿自身中位数播放量的。",
    pricingEyebrow: "按 B2B ROI 定价 · 比 Modash / HypeAuditor 便宜 6 倍",
    pricingTitle: "只要抢先签下或合作一位飙升新人，就能回本 5 年订阅费。",
    freeName: "每周 Top 15 体验版",
    freePrice: "$0",
    freeUnit: "/ 永久免费",
    freeDesc: "先看真实公域数据与爆款拆解，验证靠谱再付费。",
    freeBullets: [
      "每周免费开放前 15 位飙升达人",
      "完整爆款倍数与互动率指标",
      "支持免费下载 15 条样本 CSV",
    ],
    proName: "Scout Pro 专业版",
    proBadge: "最受欢迎",
    proPrice: "$49",
    proUnit: "/ 月",
    proDesc: "适合独立 MCN、UGC 代理商和出海 DTC 品牌增长负责人。",
    proBullets: [
      "全量飙升达人库与多维筛选",
      "未打码公开商务邮箱 + 完整 CSV 导出",
      "未签约信号识别 + 爆款 Hook 拆解",
      "每周一自动邮件推送新冒头潜力股",
    ],
    teamName: "Agency Team 机构版",
    teamPrice: "$149",
    teamUnit: "/ 月",
    teamDesc: "适合多人星探团队批量建联、对接外联自动化流程。",
    teamBullets: [
      "包含 Pro 全部权益 + 5 个团队席位",
      "自定义监控垂类与每日邮件/Slack 告警",
      "优先开放 TikTok & IG Reels 跨平台雷达",
      "内置 Sellbird / CRM 建联标准字段导出",
    ],
    checkoutCta: "通过 Creem 开通订阅",
    checkoutBusy: "正在跳转结账…",
    footerCopy: "BreakoutScout · 100% 合规公域社媒情报分析 · 无任何敏感内容",
  },
};

export function BreakoutScoutApp({ snapshot }: { snapshot: CreatorSnapshot }) {
  const [lang, setLang] = useState<Lang>("en");
  const [isDark, setIsDark] = useState(false);
  const [selectedNiche, setSelectedNiche] = useState<string>("ALL");
  const [unsignedOnly, setUnsignedOnly] = useState<boolean>(false);
  const [emailOnly, setEmailOnly] = useState<boolean>(false);
  const [minOutlier, setMinOutlier] = useState<number>(0);
  const [query, setQuery] = useState<string>("");
  const [checkoutBusy, setCheckoutBusy] = useState<string | null>(null);

  const t = COPY[lang];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.creators.filter((c) => {
      if (selectedNiche !== "ALL" && c.niche !== selectedNiche) return false;
      if (unsignedOnly && c.agencyStatus === "managed") return false;
      if (emailOnly && !c.publicEmail) return false;
      if (minOutlier > 0 && c.outlierScore < minOutlier) return false;
      if (q) {
        const hay = `${c.name} ${c.handle} ${c.niche} ${c.breakoutVideo.title} ${c.hookArchetype}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [snapshot.creators, selectedNiche, unsignedOnly, emailOnly, minOutlier, query]);

  const visibleUnlocked = filtered.slice(0, FREE_LIMIT);
  const lockedPreview = filtered.slice(FREE_LIMIT, FREE_LIMIT + 4);
  const lockedCount = Math.max(0, filtered.length - FREE_LIMIT);

  const topHooks = useMemo(
    () =>
      [...snapshot.creators]
        .sort((a, b) => b.outlierScore - a.outlierScore)
        .slice(0, 3),
    [snapshot.creators]
  );

  const startCheckout = async (plan: "scout_pro" | "agency_team") => {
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

  const downloadSampleCsv = () => {
    trackEvent("sample_csv_downloaded", { count: visibleUnlocked.length, niche: selectedNiche });
    const header = [
      "Name",
      "Handle",
      "Niche",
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
    const rows = visibleUnlocked.map((r: CreatorRecord) => [
      `"${r.name.replace(/"/g, '""')}"`,
      r.handle,
      `"${r.niche}"`,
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
    a.download = "breakoutscout_top15_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderStatusBadge = (status: CreatorRecord["agencyStatus"]) => {
    if (status === "unsigned_direct") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          {t.statusDirect}
        </span>
      );
    }
    if (status === "likely_unsigned") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
          {t.statusLikely}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
        {t.statusManaged}
      </span>
    );
  };

  return (
    <div className="relative min-h-screen">
      {/* Subtle sunlit editorial header wash */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-emerald-400/10 blur-3xl dark:bg-emerald-500/10" />
        <div className="absolute -right-24 top-10 h-[26rem] w-[26rem] rounded-full bg-orange-400/10 blur-3xl dark:bg-orange-500/10" />
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background shadow-xs">
              <Radar className="size-4" />
            </div>
            <span className="text-base font-extrabold tracking-[-0.025em] text-foreground">
              BreakoutScout
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-xs font-medium text-muted-foreground md:flex">
            <a href="#live-radar" className="hover:text-foreground">
              {t.navRadar}
            </a>
            <a href="#hook-teardowns" className="hover:text-foreground">
              {t.navHooks}
            </a>
            <a href="#pricing" className="hover:text-foreground">
              {t.navPricing}
            </a>
          </nav>

          <div className="flex items-center gap-2">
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
                const next = lang === "en" ? "zh" : "en";
                setLang(next);
                trackEvent("lang_switched", { lang: next });
              }}
            >
              {lang === "en" ? "中文" : "EN"}
            </Button>
            <Button
              size="sm"
              className="rounded-full font-semibold"
              onClick={() => startCheckout("scout_pro")}
            >
              {t.navCta}
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {/* Hero */}
        <section className="max-w-4xl">
          <Badge
            variant="outline"
            className="rounded-full border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            <span className="mr-1.5 inline-block size-2 rounded-full bg-emerald-500" />
            {t.badge} · {snapshot.generatedAt.slice(0, 10)}
          </Badge>

          <h1 className="mt-5 whitespace-pre-line text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-foreground sm:text-5xl lg:text-[3.6rem]">
            {t.heroTitle}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t.heroLead}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              className="h-11 rounded-full px-6 text-sm font-bold"
              render={<a href="#live-radar" />}
            >
              <TrendingUp data-icon="inline-start" />
              {t.ctaPrimary}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-11 rounded-full px-6 text-sm font-semibold"
              onClick={() => startCheckout("scout_pro")}
            >
              {t.ctaSecondary}
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        </section>

        {/* Live Snapshot Metrics Strip */}
        <section className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: t.statTracked, value: String(snapshot.totalCreators), accent: "text-foreground" },
            { label: t.statUnsigned, value: String(snapshot.unsignedCount), accent: "text-emerald-600 dark:text-emerald-400" },
            { label: t.statEmails, value: String(snapshot.directEmailCount), accent: "text-sky-600 dark:text-sky-400" },
            { label: t.statMaxOutlier, value: `${snapshot.maxOutlier}×`, accent: "text-orange-600 dark:text-orange-400" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border bg-card p-5 shadow-xs"
            >
              <div className="text-xs font-medium text-muted-foreground">{stat.label}</div>
              <div className={`mt-1 font-mono text-3xl font-extrabold tabular-nums ${stat.accent}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </section>

        {/* LIVE INTERACTIVE CREATOR RADAR */}
        <section id="live-radar" className="mt-14 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-[-0.025em] text-foreground sm:text-3xl">
                {t.radarTitle}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{t.radarSub}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full font-semibold"
              onClick={downloadSampleCsv}
            >
              <Download data-icon="inline-start" />
              {t.exportCsv}
            </Button>
          </div>

          {/* Filter Toolbar */}
          <div className="mt-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3.5 shadow-xs">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-9 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedNiche("ALL")}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedNiche === "ALL"
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.filterAll}
              </button>
              {snapshot.niches.map((niche) => (
                <button
                  key={niche}
                  type="button"
                  onClick={() => {
                    setSelectedNiche(niche);
                    trackEvent("niche_filtered", { niche });
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedNiche === niche
                      ? "bg-foreground text-background"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {niche}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-l border-border pl-2">
              <button
                type="button"
                onClick={() => setUnsignedOnly((v) => !v)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  unsignedOnly
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.filterUnsignedOnly}
              </button>
              <button
                type="button"
                onClick={() => setEmailOnly((v) => !v)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  emailOnly
                    ? "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.filterEmailOnly}
              </button>
              {[0, 3, 5, 10].map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setMinOutlier(mult)}
                  className={`rounded-full border px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    minOutlier === mult
                      ? "border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mult === 0 ? "Any ×" : `${mult}×+`}
                </button>
              ))}
            </div>
          </div>

          {/* Data Table */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3.5">{t.colCreator}</th>
                    <th className="px-4 py-3.5">{t.colSubs}</th>
                    <th className="px-4 py-3.5">{t.colOutlier}</th>
                    <th className="px-4 py-3.5">{t.colBreakout}</th>
                    <th className="px-4 py-3.5">{t.colStatus}</th>
                    <th className="px-4 py-3.5">{t.colEmail}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleUnlocked.map((c) => (
                    <tr key={c.id} className="transition-colors hover:bg-muted/25">
                      <td className="px-4 py-3.5">
                        <a
                          href={c.channelUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="group flex items-center gap-3"
                        >
                          {c.avatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={c.avatar}
                              alt={c.name}
                              width={36}
                              height={36}
                              className="size-9 rounded-full border border-border object-cover"
                            />
                          ) : (
                            <div className="flex size-9 items-center justify-center rounded-full bg-muted font-bold">
                              {c.name.slice(0, 1)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 font-semibold text-foreground group-hover:text-emerald-600">
                              <span className="max-w-[165px] truncate">{c.name}</span>
                              <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {c.niche} · {c.country}
                            </div>
                          </div>
                        </a>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                        <div className="font-bold text-foreground">{fmtNum(c.subscribers)}</div>
                        <div className="text-[11px] text-muted-foreground">
                          med {fmtNum(c.medianViews)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-extrabold tabular-nums ${
                            c.outlierScore >= 10
                              ? "bg-orange-500/15 text-orange-700 dark:text-orange-300"
                              : "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          <Flame className="size-3" />
                          {c.outlierScore}×
                        </span>
                        <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                          {fmtNum(c.breakoutViews)} views · {c.engagementRate}% eng
                        </div>
                      </td>

                      <td className="max-w-[320px] px-4 py-3.5">
                        <a
                          href={c.breakoutVideo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="line-clamp-1 font-medium text-foreground hover:text-emerald-600 hover:underline"
                        >
                          {c.breakoutVideo.title}
                        </a>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="rounded bg-muted px-1.5 py-0.5 font-semibold text-foreground/80">
                            {c.hookArchetype}
                          </span>
                          <span>{c.breakoutVideo.publishedAt}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">{renderStatusBadge(c.agencyStatus)}</td>

                      <td className="px-4 py-3.5 font-mono text-xs">
                        {c.publicEmail ? (
                          <a
                            href={`mailto:${c.publicEmail}`}
                            onClick={() =>
                              trackEvent("creator_email_clicked", { niche: c.niche })
                            }
                            className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline dark:text-emerald-300"
                          >
                            <Mail className="size-3.5 shrink-0" />
                            <span className="max-w-[165px] truncate">{c.publicEmail}</span>
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {/* Blurred Pro Preview Rows */}
                  {lockedPreview.map((c) => (
                    <tr key={c.id} className="select-none bg-muted/15 opacity-55 blur-[3.5px]">
                      <td className="px-4 py-3.5 font-semibold">{c.name}</td>
                      <td className="px-4 py-3.5 font-mono text-xs">{fmtNum(c.subscribers)}</td>
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-orange-600">
                        {c.outlierScore}×
                      </td>
                      <td className="px-4 py-3.5 text-xs">{c.breakoutVideo.title}</td>
                      <td className="px-4 py-3.5">{renderStatusBadge(c.agencyStatus)}</td>
                      <td className="px-4 py-3.5 font-mono text-xs">
                        {maskEmail(c.publicEmail)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paywall Unlock Bar */}
            {lockedCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-gradient-to-r from-emerald-500/8 via-background to-orange-500/8 px-6 py-5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-foreground text-background">
                    <Lock className="size-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-foreground">
                      +{lockedCount} {t.lockedBannerTitle}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{t.lockedBannerSub}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="lg"
                  className="rounded-full px-6 text-xs font-bold"
                  disabled={checkoutBusy !== null}
                  onClick={() => startCheckout("scout_pro")}
                >
                  {checkoutBusy === "scout_pro" ? t.checkoutBusy : t.unlockBtn}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Top 3 Breakout Hook Teardowns */}
        <section id="hook-teardowns" className="mt-20 scroll-mt-24 border-t border-border pt-14">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-[-0.025em] text-foreground sm:text-3xl">
              {t.hooksTitle}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{t.hooksSub}</p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {topHooks.map((c) => (
              <Card key={c.id} className="flex flex-col justify-between overflow-hidden border-border bg-card">
                <div>
                  {c.breakoutVideo.thumbnail && (
                    <a
                      href={c.breakoutVideo.url}
                      target="_blank"
                      rel="noreferrer"
                      className="relative block aspect-video overflow-hidden bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.breakoutVideo.thumbnail}
                        alt={c.breakoutVideo.title}
                        className="size-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-1 font-mono text-xs font-extrabold text-white shadow">
                        <Flame className="size-3" />
                        {c.outlierScore}×
                      </span>
                    </a>
                  )}
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">{c.name}</span>
                      <span className="font-mono">{fmtNum(c.subscribers)} subs</span>
                    </div>
                    <CardTitle className="line-clamp-2 text-base leading-snug">
                      {c.breakoutVideo.title}
                    </CardTitle>
                    <CardDescription className="pt-1 text-xs leading-relaxed">
                      <strong className="text-foreground">{c.hookArchetype}:</strong>{" "}
                      {c.hookInsight}
                    </CardDescription>
                  </CardHeader>
                </div>
                <CardFooter className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="font-mono text-muted-foreground">
                    {fmtNum(c.breakoutViews)} vs {fmtNum(c.medianViews)} med
                  </span>
                  <a
                    href={c.breakoutVideo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    Watch <ExternalLink className="size-3" />
                  </a>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>

        {/* B2B Pricing */}
        <section id="pricing" className="mt-20 scroll-mt-24 border-t border-border pt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              {t.pricingEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-foreground sm:text-4xl">
              {t.pricingTitle}
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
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
              <CardContent className="flex flex-col gap-2.5 text-xs text-foreground/85">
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
                  variant="outline"
                  size="lg"
                  className="h-10 w-full rounded-full font-semibold"
                  onClick={downloadSampleCsv}
                >
                  {t.exportCsv}
                </Button>
              </CardFooter>
            </Card>

            {/* Pro */}
            <Card className="flex flex-col justify-between border-emerald-500/45 bg-gradient-to-b from-emerald-50/70 to-white shadow-lg shadow-emerald-500/10 dark:from-emerald-950/35 dark:to-[#0f1522]">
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
              <CardContent className="flex flex-col gap-2.5 text-xs text-foreground/85">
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
                  onClick={() => startCheckout("scout_pro")}
                >
                  {checkoutBusy === "scout_pro" ? t.checkoutBusy : t.checkoutCta}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>

            {/* Agency Team */}
            <Card className="flex flex-col justify-between border-border bg-card">
              <CardHeader>
                <CardTitle className="text-base">{t.teamName}</CardTitle>
                <div className="flex items-baseline gap-1.5 pt-2">
                  <span className="font-mono text-4xl font-extrabold">{t.teamPrice}</span>
                  <span className="text-xs text-muted-foreground">{t.teamUnit}</span>
                </div>
                <CardDescription className="pt-2 text-xs">{t.teamDesc}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5 text-xs text-foreground/85">
                <Separator className="mb-1" />
                {t.teamBullets.map((b) => (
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
                  onClick={() => startCheckout("agency_team")}
                >
                  {checkoutBusy === "agency_team" ? t.checkoutBusy : t.checkoutCta}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>
          </div>
        </section>
      </main>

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
