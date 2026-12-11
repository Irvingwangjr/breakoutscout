import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  Flame,
  Mail,
  Play,
  Radar,
  ShieldCheck,
} from "lucide-react";
import {
  fmtCompact,
  getArchivedCreators,
  getCreatorBySlug,
  getEstFairRate,
  getNicheSlugByName,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { CompactDigestBox, CopyPitchBox } from "@/components/SeoWidgets";

export const dynamicParams = false;

export function generateStaticParams() {
  return getArchivedCreators().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const creator = getCreatorBySlug(slug);
  if (!creator) return {};

  const emailNote = creator.publicEmail
    ? "Verified direct business email included."
    : "Unsigned creator signals & 12-video view trajectory included.";
  const title = `${creator.name} YouTube Stats, ${creator.outlierScore}× Outlier Score & Business Email`;
  const description = `${creator.name} (${creator.handle}) is a rising ${creator.niche} YouTube creator (${fmtCompact(creator.subscribers)} subs, ${creator.country}) whose video hit ${fmtCompact(creator.breakoutViews)} views (${creator.outlierScore}× median). ${emailNote}`;

  return {
    title,
    description,
    alternates: { canonical: `/creator/${creator.slug}` },
    openGraph: {
      title: `${title} | BreakoutScout`,
      description,
      url: `${SITE_URL}/creator/${creator.slug}`,
      type: "profile",
      images: creator.breakoutVideo.thumbnail
        ? [{ url: creator.breakoutVideo.thumbnail, alt: creator.breakoutVideo.title }]
        : undefined,
    },
  };
}

function truncateWords(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  const cut = str.slice(0, maxLen).replace(/\s+\S*$/, "").trim();
  return `${cut || str.slice(0, maxLen).trim()}…`;
}

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const creator = getCreatorBySlug(slug);
  if (!creator) notFound();

  const nicheSlug = getNicheSlugByName(creator.niche);
  const related = getArchivedCreators()
    .filter((c) => c.niche === creator.niche && c.slug !== creator.slug)
    .slice(0, 6);

  const pitch = `Subject: Loved your "${truncateWords(creator.breakoutVideo.title, 48)}" video (${fmtCompact(creator.breakoutViews)} views!)

Hi ${creator.name},

Just saw your recent ${creator.format.toLowerCase()} video hit ${fmtCompact(creator.breakoutViews)} views (${creator.outlierScore}x your channel median) — awesome pacing and hook.

We're partnering with rising ${creator.niche} creators this month for a straightforward paid integration (direct creator deal, fast turnaround). Would you be open to a quick 2-line brief and your rate card?

Best,
[Your Name]`;

  const statusLabel =
    creator.agencyStatus === "unsigned_direct"
      ? "Unsigned · Direct Email"
      : creator.agencyStatus === "likely_unsigned"
      ? "Likely Unsigned (Independent)"
      : "Agency / Custom Domain";
  const fairRate = getEstFairRate(creator);
  const socials = creator.socials || {};

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateModified: creator.lastSeenDate || creator.breakoutVideo.publishedAt,
    mainEntity: {
      "@type": "Person",
      name: creator.name,
      alternateName: creator.handle,
      url: creator.channelUrl,
      sameAs: [creator.channelUrl],
      description: `${creator.niche} YouTube creator (${fmtCompact(creator.subscribers)} subscribers, ${creator.country}) with a ${creator.outlierScore}x breakout video.`,
      ...(creator.publicEmail ? { email: `mailto:${creator.publicEmail}` } : {}),
    },
  };

  const maxBarViews = Math.max(
    ...(creator.recentHistory || []).map((h) => h.views),
    1
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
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
              href={`/niches/${nicheSlug}`}
              className="text-muted-foreground hover:text-foreground"
            >
              {creator.niche} Radar
            </Link>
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
              All Rising Creators
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            BreakoutScout
          </Link>
          <span>/</span>
          <Link href={`/niches/${nicheSlug}`} className="hover:text-foreground">
            {creator.niche}
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">{creator.name}</span>
        </nav>

        {/* Creator Hero */}
        <section className="mt-5 flex flex-col justify-between gap-5 rounded-3xl border border-border bg-card p-6 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {creator.avatar && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={creator.avatar}
                alt={creator.name}
                width={64}
                height={64}
                referrerPolicy="no-referrer"
                className="size-16 rounded-full border border-border object-cover"
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-[-0.025em] sm:text-3xl">
                  {creator.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                  <Flame className="size-3.5" />
                  {creator.outlierScore}× Outlier
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {creator.handle} · {creator.niche} · {creator.country} ·{" "}
                <strong className="text-foreground">{statusLabel}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {creator.publicEmail && (
              <a
                href={`mailto:${creator.publicEmail}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-4 py-2 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300"
              >
                <Mail className="size-3.5" />
                {creator.publicEmail}
              </a>
            )}
            <a
              href={creator.channelUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background hover:opacity-90"
            >
              Open YouTube Channel
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </section>

        {/* Key Metrics */}
        <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Subscribers", val: fmtCompact(creator.subscribers) },
            { label: "Same-Format Median", val: fmtCompact(creator.medianViews) },
            { label: "Breakout Views", val: fmtCompact(creator.breakoutViews) },
            { label: "Outlier Multiple", val: `${creator.outlierScore}×` },
            { label: "Engagement Rate", val: `${creator.engagementRate}%` },
            {
              label: `Est. Fair Deal (${fairRate.cpmBasis.split(" ")[0]})`,
              val: `$${fairRate.low}–$${fairRate.high}`,
            },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-2xl border border-border bg-card p-4 text-center"
            >
              <div className="font-mono text-xl font-extrabold tabular-nums">
                {m.val}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {m.label}
              </div>
            </div>
          ))}
        </section>

        {/* Main 2-Column Dossier */}
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
            {/* Breakout Video Card */}
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <a
                href={creator.breakoutVideo.url}
                target="_blank"
                rel="noreferrer"
                className="group relative block bg-muted"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={creator.breakoutVideo.thumbnail}
                  alt={creator.breakoutVideo.title}
                  referrerPolicy="no-referrer"
                  className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <span className="flex size-12 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-lg">
                    <Play className="ml-0.5 size-5 fill-current" />
                  </span>
                </span>
                <span className="absolute left-3 top-3 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  YouTube · {creator.format}
                </span>
              </a>
              <div className="p-5">
                <h2 className="text-lg font-bold leading-snug">
                  {creator.breakoutVideo.title}
                </h2>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Published {creator.breakoutVideo.publishedAt} ·{" "}
                  {fmtCompact(creator.breakoutViews)} views (
                  {creator.outlierScore}× above {fmtCompact(creator.medianViews)}{" "}
                  same-format median)
                </p>
                <div className="mt-4 rounded-xl border border-orange-500/25 bg-orange-500/[0.06] p-3.5">
                  <div className="text-xs font-bold text-orange-700 dark:text-orange-300">
                    Why It Broke Out · {creator.hookArchetype}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-foreground/85">
                    {creator.hookInsight}
                  </p>
                </div>
              </div>
            </div>

            {/* 12-Video Trajectory */}
            {creator.recentHistory && creator.recentHistory.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Last {creator.recentHistory.length} Uploads View Trajectory</span>
                  <span className="font-mono text-muted-foreground">
                    median {fmtCompact(creator.medianViews)}
                  </span>
                </div>
                <div className="mt-4 flex h-32 items-end gap-1.5">
                  {creator.recentHistory.map((pt) => {
                    const pct = Math.max(8, Math.round((pt.views / maxBarViews) * 100));
                    return (
                      <div
                        key={pt.id}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                        title={`${pt.publishedAt || "Upload"} · ${fmtCompact(pt.views)} views`}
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
                          {fmtCompact(pt.views)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Contact, Agency Analysis & Outreach Pitch */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="text-sm font-extrabold">
                Sponsorship &amp; Agency Verification
              </h2>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-border/60 pb-2">
                  <dt className="text-muted-foreground">Representation Signal</dt>
                  <dd className="font-semibold text-foreground">{statusLabel}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-border/60 pb-2">
                  <dt className="text-muted-foreground">Public Business Email</dt>
                  <dd className="font-mono font-semibold">
                    {creator.publicEmail ? (
                      <a
                        href={`mailto:${creator.publicEmail}`}
                        className="text-emerald-700 underline dark:text-emerald-300"
                      >
                        {creator.publicEmail}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">Check YouTube About tab</span>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-border/60 pb-2">
                  <dt className="text-muted-foreground">Primary Niche</dt>
                  <dd>
                    <Link
                      href={`/niches/${nicheSlug}`}
                      className="font-semibold text-foreground underline-offset-2 hover:underline"
                    >
                      {creator.niche}
                    </Link>
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-border/60 pb-2">
                  <dt className="text-muted-foreground">Country / Format</dt>
                  <dd className="font-semibold">
                    {creator.country} · {creator.format}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-border/60 pb-2">
                  <dt className="text-muted-foreground">Est. Fair Flat Rate</dt>
                  <dd className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    ${fairRate.low}–${fairRate.high} ({fairRate.cpmBasis})
                  </dd>
                </div>
                {(socials.instagram || socials.tiktok || socials.linktree) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                    <dt className="text-muted-foreground">Multi-Channel DM</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {socials.instagram && (
                        <a
                          href={socials.instagram}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-pink-500/35 bg-pink-500/10 px-2 py-0.5 text-[11px] font-bold text-pink-700 hover:underline dark:text-pink-300"
                        >
                          Instagram ↗
                        </a>
                      )}
                      {socials.tiktok && (
                        <a
                          href={socials.tiktok}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground hover:underline"
                        >
                          TikTok ↗
                        </a>
                      )}
                      {socials.linktree && (
                        <a
                          href={socials.linktree}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                        >
                          Link-in-Bio ↗
                        </a>
                      )}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Last Verified</dt>
                  <dd className="font-mono">
                    {creator.lastSeenDate || creator.breakoutVideo.publishedAt}
                  </dd>
                </div>
              </dl>
            </div>

            <CopyPitchBox pitch={pitch} creatorName={creator.name} />
          </div>
        </section>

        {/* Daily Digest CTA */}
        <div className="mt-8">
          <CompactDigestBox
            defaultNiche={creator.niche}
            heading={`Want more rising ${creator.niche} creators like ${creator.name} in your inbox every morning?`}
          />
        </div>

        {/* Related Creators in Same Niche */}
        {related.length > 0 && (
          <section className="mt-10 border-t border-border pt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                More Rising {creator.niche} YouTube Creators
              </h2>
              <Link
                href={`/niches/${nicheSlug}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-foreground hover:underline"
              >
                View all {creator.niche}
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/creator/${r.slug}`}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition-colors hover:border-foreground/30"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold">{r.name}</span>
                      <span className="shrink-0 rounded-full bg-orange-500/15 px-2 py-0.5 font-mono text-[11px] font-extrabold text-orange-700 dark:text-orange-300">
                        {r.outlierScore}×
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {r.breakoutVideo.title}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                    <span>
                      {fmtCompact(r.subscribers)} subs · {r.country}
                    </span>
                    <span className="font-semibold text-foreground">Profile →</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-emerald-500" />
            BreakoutScout · 100% Public YouTube Data API Analytics
          </span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-foreground">
              Daily Radar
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
