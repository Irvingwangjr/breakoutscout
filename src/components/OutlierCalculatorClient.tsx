"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, Flame, Search, Sparkles } from "lucide-react";

interface QuickCreator {
  slug: string;
  name: string;
  handle: string;
  niche: string;
  country: string;
  subscribers: number;
  medianViews: number;
  breakoutViews: number;
  outlierScore: number;
}

function parseViewToken(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/,/g, "");
  if (!s) return null;
  const m = s.match(/^(\d+(?:\.\d+)?)\s*([km])?$/);
  if (!m) return null;
  const n = Number(m[1]);
  if (Number.isNaN(n) || n <= 0) return null;
  if (m[2] === "m") return Math.round(n * 1_000_000);
  if (m[2] === "k") return Math.round(n * 1_000);
  return Math.round(n);
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

export function OutlierCalculatorClient({
  creators,
}: {
  creators: QuickCreator[];
}) {
  const [targetViewsInput, setTargetViewsInput] = useState("145000");
  const [baselineInput, setBaselineInput] = useState(
    "4200, 3800, 5100, 2900, 6400, 4700, 3500, 5800, 4100, 4900"
  );
  const [cpmInput, setCpmInput] = useState("22");
  const [lookupQuery, setLookupQuery] = useState("");

  const result = useMemo(() => {
    const targetViews = parseViewToken(targetViewsInput) || 0;
    const baseline = baselineInput
      .split(/[\s,;\n]+/)
      .map(parseViewToken)
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b);

    if (baseline.length === 0 || targetViews <= 0) {
      return null;
    }

    const mid = Math.floor(baseline.length / 2);
    const median =
      baseline.length % 2 === 0
        ? Math.round((baseline[mid - 1] + baseline[mid]) / 2)
        : baseline[mid];
    const mean = Math.round(
      baseline.reduce((sum, v) => sum + v, 0) / baseline.length
    );
    const outlierScore = Number((targetViews / Math.max(median, 1)).toFixed(1));
    const cpm = Math.max(5, Number(cpmInput) || 20);
    const estFairRate = Math.round((median / 1000) * cpm);
    const estBreakoutValue = Math.round((targetViews / 1000) * cpm);

    let tier = "Normal Upload";
    let tierColor = "text-muted-foreground";
    if (outlierScore >= 20) {
      tier = "Mega Breakout (Top 1% Viral Anomaly)";
      tierColor = "text-orange-600 dark:text-orange-400";
    } else if (outlierScore >= 5) {
      tier = "Strong Breakout (Prime Sponsorship Signal)";
      tierColor = "text-emerald-600 dark:text-emerald-400";
    } else if (outlierScore >= 2.5) {
      tier = "Rising Outlier (Above-Trend Momentum)";
      tierColor = "text-sky-600 dark:text-sky-400";
    }

    return {
      targetViews,
      baselineCount: baseline.length,
      median,
      mean,
      outlierScore,
      tier,
      tierColor,
      estFairRate,
      estBreakoutValue,
    };
  }, [targetViewsInput, baselineInput, cpmInput]);

  const matches = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return creators.slice(0, 6);
    return creators
      .filter((c) =>
        `${c.name} ${c.handle} ${c.niche}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [creators, lookupQuery]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Interactive Calculator */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-xs lg:col-span-7">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-300">
          <Calculator className="size-4" />
          Same-Format Outlier Score Formula
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold">
            Breakout Video Views (supports 145k, 1.2m)
            <input
              type="text"
              value={targetViewsInput}
              onChange={(e) => setTargetViewsInput(e.target.value)}
              placeholder="e.g. 145000 or 145k"
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm outline-none focus:border-emerald-500"
            />
          </label>
          <label className="text-xs font-semibold">
            Niche Sponsorship CPM Benchmark ($ USD)
            <input
              type="number"
              min={5}
              max={150}
              value={cpmInput}
              onChange={(e) => setCpmInput(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm outline-none focus:border-emerald-500"
            />
          </label>
        </div>

        <label className="mt-4 block text-xs font-semibold">
          Recent 6–12 Same-Format Upload Views (comma or space separated)
          <textarea
            rows={3}
            value={baselineInput}
            onChange={(e) => setBaselineInput(e.target.value)}
            placeholder="4200, 3800, 5100, 2900, 6400..."
            className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono text-xs outline-none focus:border-emerald-500"
          />
        </label>

        {result && (
          <div className="mt-5 rounded-2xl border border-orange-500/30 bg-gradient-to-br from-orange-500/[0.07] via-card to-emerald-500/[0.05] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Exact Outlier Score
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-extrabold text-orange-600 dark:text-orange-400">
                    {result.outlierScore}×
                  </span>
                  <span className={`text-xs font-bold ${result.tierColor}`}>
                    {result.tier}
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1 font-mono text-[11px] font-semibold text-muted-foreground">
                <Flame className="size-3.5 text-orange-500" />
                {fmtNum(result.targetViews)} ÷ {fmtNum(result.median)} med
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: `Median (${result.baselineCount} vids)`, val: fmtNum(result.median) },
                { label: "Mean (Average)", val: fmtNum(result.mean) },
                { label: "Fair Flat Rate", val: `$${result.estFairRate.toLocaleString()}` },
                { label: "Breakout Ad Value", val: `$${result.estBreakoutValue.toLocaleString()}` },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-border bg-background/85 p-2.5 text-center"
                >
                  <div className="font-mono text-sm font-extrabold">{m.val}</div>
                  <div className="text-[10px] text-muted-foreground">{m.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Instant Pre-Computed Live Lookup */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-xs lg:col-span-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-sky-700 dark:text-sky-300">
          <Sparkles className="size-4" />
          Instant Pre-Scored Channels ({creators.length})
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Search any rising creator already scored by our daily YouTube Data API
          pipeline — click to view their full 12-video chart &amp; direct email.
        </p>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
            placeholder="Search creator, @handle, or niche..."
            className="h-9 w-full rounded-xl border border-border bg-background pl-8 pr-3 text-xs outline-none focus:border-emerald-500"
          />
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {matches.map((c) => (
            <Link
              key={c.slug}
              href={`/creator/${c.slug}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background p-3 transition-colors hover:border-foreground/30"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-foreground">
                  {c.name}
                </div>
                <div className="truncate font-mono text-[10px] text-muted-foreground">
                  {fmtNum(c.subscribers)} subs · med {fmtNum(c.medianViews)} →{" "}
                  {fmtNum(c.breakoutViews)} · {c.niche}
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-orange-500/15 px-2 py-0.5 font-mono text-xs font-extrabold text-orange-700 dark:text-orange-300">
                {c.outlierScore}×
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
