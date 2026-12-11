import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Flame,
  Globe,
  Mail,
  Radar,
  ShieldCheck,
} from "lucide-react";
import {
  fmtCompact,
  NICHE_DEFS,
  type ArchivedCreator,
  type NicheSeoDef,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { CompactDigestBox } from "./SeoWidgets";

export function NicheLeaderboardView({
  def,
  creators,
  tier1Only,
  editionDate,
}: {
  def: NicheSeoDef;
  creators: ArchivedCreator[];
  tier1Only: boolean;
  editionDate: string;
}) {
  const emailCount = creators.filter((c) => Boolean(c.publicEmail)).length;
  const unsignedCount = creators.filter((c) => c.agencyStatus !== "managed").length;
  const maxOutlier = creators.length
    ? Math.max(...creators.map((c) => c.outlierScore))
    : 0;

  const pagePath = tier1Only ? `/niches/${def.slug}/us` : `/niches/${def.slug}`;
  const headline = tier1Only ? def.usHeadline : def.headline;
  const desc = tier1Only ? def.usDescription : def.description;

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: headline,
    description: desc,
    url: `${SITE_URL}${pagePath}`,
    numberOfItems: creators.length,
    itemListElement: creators.slice(0, 25).map((c, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${c.name} (${c.outlierScore}x Outlier)`,
      url: `${SITE_URL}/creator/${c.slug}`,
    })),
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How do I find rising unsigned ${def.name} YouTube creators to sponsor?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Track channels with 3k–120k subscribers whose latest video hits 5x–500x above their own same-format median views (Outlier Score), then filter for direct personal or studio email domains. BreakoutScout updates this ${def.name} list daily for free.`,
        },
      },
      {
        "@type": "Question",
        name: `How much does it cost to sponsor a rising ${def.name} micro-YouTuber?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: def.buyerTip,
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background">
              <Radar className="size-4" />
            </div>
            <span className="text-base font-extrabold tracking-[-0.025em]">
              BreakoutScout
            </span>
          </Link>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link
              href="/tools/youtube-outlier-calculator"
              className="hidden text-muted-foreground hover:text-foreground sm:inline"
            >
              Outlier Calculator
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 hover:bg-muted"
            >
              <ArrowLeft className="size-3.5" />
              Full Radar &amp; CSV
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            BreakoutScout
          </Link>
          <span>/</span>
          <Link href={`/niches/${def.slug}`} className="hover:text-foreground">
            {def.name}
          </Link>
          {tier1Only && (
            <>
              <span>/</span>
              <span className="font-semibold text-foreground">US &amp; Tier-1</span>
            </>
          )}
        </nav>

        {/* Masthead */}
        <section className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-0.5 text-xs font-semibold text-orange-700 dark:text-orange-300">
              <Flame className="size-3.5" />
              Updated {editionDate} · 100% Free
            </div>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">
              {headline}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {desc}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link
                href={`/niches/${def.slug}`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                  !tier1Only
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <Globe className="size-3.5" />
                Global {def.name}
              </Link>
              <Link
                href={`/niches/${def.slug}/us`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                  tier1Only
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                US &amp; Tier-1 (US·UK·CA·AU)
              </Link>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-4 gap-2.5">
            {[
              { label: "Creators", val: String(creators.length) },
              { label: "Unsigned", val: String(unsignedCount) },
              { label: "Direct Emails", val: String(emailCount) },
              { label: "Top Multiple", val: `${maxOutlier}×` },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-center"
              >
                <div className="font-mono text-lg font-extrabold tabular-nums">
                  {k.val}
                </div>
                <div className="text-[10px] text-muted-foreground">{k.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Sponsorship Tip Banner */}
        <section className="mt-6 rounded-2xl border border-border bg-muted/35 px-4 py-3 text-xs leading-relaxed text-foreground/90">
          <strong className="font-bold text-foreground">Sponsor Tip:</strong>{" "}
          {def.buyerTip}
        </section>

        {/* Creator Grid */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((c, idx) => (
            <article
              key={c.slug}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card transition-all hover:border-foreground/30 hover:shadow-md"
            >
              <div>
                <Link
                  href={`/creator/${c.slug}`}
                  className="relative block aspect-video overflow-hidden bg-muted"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.breakoutVideo.thumbnail}
                    alt={c.breakoutVideo.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    #{idx + 1} · {c.format}
                  </span>
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white">
                    <Flame className="size-3" />
                    {c.outlierScore}×
                  </span>
                </Link>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/creator/${c.slug}`}
                      className="truncate text-sm font-extrabold hover:underline"
                    >
                      {c.name}
                    </Link>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {fmtCompact(c.subscribers)} subs · {c.country}
                    </span>
                  </div>
                  <h2 className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-foreground/90">
                    <Link href={`/creator/${c.slug}`} className="hover:underline">
                      {c.breakoutVideo.title}
                    </Link>
                  </h2>
                  <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                    {fmtCompact(c.breakoutViews)} views (med{" "}
                    {fmtCompact(c.medianViews)}) · {c.engagementRate}% eng
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/70 bg-muted/20 px-4 py-2.5 text-[11px]">
                {c.publicEmail ? (
                  <a
                    href={`mailto:${c.publicEmail}`}
                    className="inline-flex min-w-0 items-center gap-1 font-mono text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    <Mail className="size-3 shrink-0" />
                    <span className="truncate">{c.publicEmail}</span>
                  </a>
                ) : (
                  <span className="text-muted-foreground">
                    {c.agencyStatus === "managed" ? "Agency Domain" : "Likely Unsigned"}
                  </span>
                )}
                <Link
                  href={`/creator/${c.slug}`}
                  className="inline-flex shrink-0 items-center gap-0.5 font-bold text-foreground hover:underline"
                >
                  Dossier
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </section>

        {/* Digest CTA */}
        <div className="mt-10">
          <CompactDigestBox
            defaultNiche={def.name}
            heading={`Get tomorrow's new 10×+ ${def.name} breakout creators + direct emails`}
          />
        </div>

        {/* Cross-link all other niches for clean crawlable graph */}
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="text-sm font-extrabold">
            Explore Other Rising YouTube Creator Niches
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {NICHE_DEFS.map((n) => (
              <Link
                key={n.slug}
                href={tier1Only ? `/niches/${n.slug}/us` : `/niches/${n.slug}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  n.slug === def.slug
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {n.name}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-emerald-500" />
            BreakoutScout · 100% Free Daily Automated YouTube Radar
          </span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <Link href="/tools/youtube-outlier-calculator" className="hover:text-foreground">
              Outlier Calculator
            </Link>
            <Link href="/sitemap.xml" className="font-mono hover:text-foreground">
              sitemap.xml
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
