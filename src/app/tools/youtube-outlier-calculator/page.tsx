import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Radar, ShieldCheck } from "lucide-react";
import { getArchivedCreators, NICHE_DEFS } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { OutlierCalculatorClient } from "@/components/OutlierCalculatorClient";
import { CompactDigestBox } from "@/components/SeoWidgets";

export const metadata: Metadata = {
  title: "Free YouTube Outlier Score Calculator & Sponsorship Rate Estimator",
  description:
    "Calculate any YouTube video's exact Outlier Score (views ÷ same-format channel median), compare against mean views, and estimate fair micro-influencer sponsorship flat rates. 100% free, no login.",
  alternates: { canonical: "/tools/youtube-outlier-calculator" },
  openGraph: {
    title: "Free YouTube Outlier Score Calculator | BreakoutScout",
    description:
      "Compute exact YouTube Outlier Scores (views ÷ median) and fair micro-creator sponsorship rates in seconds. 100% free.",
    url: `${SITE_URL}/tools/youtube-outlier-calculator`,
    type: "website",
  },
};

export default function YoutubeOutlierCalculatorPage() {
  const creators = getArchivedCreators().map((c) => ({
    slug: c.slug,
    name: c.name,
    handle: c.handle,
    niche: c.niche,
    country: c.country,
    subscribers: c.subscribers,
    medianViews: c.medianViews,
    breakoutViews: c.breakoutViews,
    outlierScore: c.outlierScore,
  }));

  const webAppLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "YouTube Outlier Score Calculator",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    url: `${SITE_URL}/tools/youtube-outlier-calculator`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description:
      "Free calculator for YouTube Outlier Scores (breakout views divided by same-format median views) and micro-influencer sponsorship pricing benchmarks.",
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppLd) }}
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
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" />
            Today&apos;s Daily Radar
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">
            Free YouTube Outlier Score Calculator
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Calculate whether a YouTube video is a true breakout anomaly using{" "}
            <strong className="text-foreground">same-format median views</strong>{" "}
            (never skewed by one old viral hit), plus estimate fair flat-rate
            sponsorship pricing for micro-creators.
          </p>
        </div>

        <div className="mt-6">
          <OutlierCalculatorClient creators={creators} />
        </div>

        {/* SEO Explanatory Content */}
        <section className="mt-10 grid gap-5 rounded-3xl border border-border bg-card p-6 md:grid-cols-3">
          <div>
            <h2 className="text-sm font-extrabold">Why Median Beats Average</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              One viral Short can inflate a channel&apos;s mean views by 5×.
              Using the median of the last 8–12 same-format uploads isolates a
              creator&apos;s true baseline floor before you sign a sponsorship.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Separate Shorts vs Long-Form</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              YouTube Shorts and Long-Form have totally different view
              distributions and CPMs. Always compute Outlier Score against
              uploads of the exact same format.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-extrabold">What Counts as a Breakout?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Anything above <strong>5× median</strong> signals strong algorithm
              pull; <strong>10×–100×</strong> on a 3k–80k unsigned channel is
              the golden window to sponsor before talent agencies arrive.
            </p>
          </div>
        </section>

        <div className="mt-8">
          <CompactDigestBox heading="Skip manual math — get today's Top 10 pre-scored 10×+ YouTube creators in your inbox" />
        </div>

        <section className="mt-10 border-t border-border pt-6">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
            Browse Pre-Scored Rising Creators by Niche
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {NICHE_DEFS.map((n) => (
              <Link
                key={n.slug}
                href={`/niches/${n.slug}`}
                className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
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
            BreakoutScout · Free Creator Intelligence Tools
          </span>
          <Link href="/" className="hover:text-foreground">
            Back to BreakoutScout →
          </Link>
        </div>
      </footer>
    </div>
  );
}
