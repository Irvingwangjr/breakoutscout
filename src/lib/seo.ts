import snapshotData from "../../data/creators_snapshot.json";
import archiveData from "../../data/creators_archive.json";
import type { CreatorRecord, CreatorSnapshot } from "./types";

export const TIER1_COUNTRIES = new Set([
  "US",
  "GB",
  "CA",
  "AU",
  "NZ",
  "DE",
  "FR",
  "NL",
  "SE",
  "IE",
  "IT",
  "CH",
  "NO",
  "DK",
  "SG",
]);

export interface NicheSeoDef {
  slug: string;
  name: string;
  headline: string;
  usHeadline: string;
  description: string;
  usDescription: string;
  buyerTip: string;
}

export const NICHE_DEFS: NicheSeoDef[] = [
  {
    slug: "ai-tech-tools",
    name: "AI & Tech Tools",
    headline: "Rising AI & Tech Tools YouTube Creators to Sponsor",
    usHeadline: "Rising US & Tier-1 AI & Tech YouTube Creators (Direct Emails)",
    description:
      "Daily list of 3k–120k unsigned AI, SaaS, coding, and tech review YouTube channels hitting 5x–500x outlier views — complete with 12-video trajectories and verified business emails.",
    usDescription:
      "Unsigned US, UK, Canada & Tier-1 AI and tech YouTubers breaking out right now. Ideal for AI SaaS launches, developer tools, and productivity apps.",
    buyerTip:
      "AI SaaS founders get the highest ROI sponsoring 5k–45k tutorial channels right after a workflow video spikes — flat rates are typically $200–$800 with high buyer intent.",
  },
  {
    slug: "beauty-skincare",
    name: "Beauty & Skincare",
    headline: "Rising Beauty & Skincare YouTube Creators (Micro & Mid-Tier)",
    usHeadline: "Small US & Tier-1 Beauty & Skincare YouTubers to Sponsor",
    description:
      "Discover unsigned 3k–120k skincare, makeup, and dermatology YouTube creators hitting breakout views this week. 100% free with public emails and CSV export.",
    usDescription:
      "US and Tier-1 English-speaking beauty & skincare micro-YouTubers spiking above their channel median — vetted for real engagement and direct creator emails.",
    buyerTip:
      "Look for Shorts + Long-Form routine teardowns with >3% engagement; independent skincare creators convert far better on honest ingredient reviews than glossy agency spots.",
  },
  {
    slug: "food-cooking",
    name: "Food & Cooking",
    headline: "Rising Food, Coffee & Cooking YouTube Creators",
    usHeadline: "US & Tier-1 Food, Coffee & Kitchen YouTubers to Sponsor",
    description:
      "Daily radar of 3k–120k rising cooking, coffee, and kitchen gear YouTube creators hitting 10x–500x breakout outlier views with verified direct business emails.",
    usDescription:
      "Unsigned US & Tier-1 food, specialty coffee, and home cooking YouTube channels breaking out right now — built for DTC food, beverage, and cookware brands.",
    buyerTip:
      "Technique teardowns (like coffee brewing or weeknight recipes) pull massive long-tail search views for months after upload, multiplying sponsorship CPM value.",
  },
  {
    slug: "fitness-running",
    name: "Fitness & Running",
    headline: "Rising Fitness, Gym & Running YouTube Creators",
    usHeadline: "US & Tier-1 Micro Fitness & Running YouTubers (Under 120k)",
    description:
      "Track rising 3k–120k running, gym, hybrid athlete, and wellness YouTube channels hitting breakout views before agencies sign them. Free direct emails included.",
    usDescription:
      "Rising US, UK, Canadian & Australian fitness and running creators under 120k subs — perfect for apparel, supplements, wearables, and training apps.",
    buyerTip:
      "Race-prep vlogs and honest gear tests attract hyper-loyal niche audiences willing to click affiliate links for shoes, watches, and recovery tools.",
  },
  {
    slug: "fashion-try-on",
    name: "Fashion & Try-On",
    headline: "Rising Fashion, Haul & Style YouTube Creators",
    usHeadline: "US & Tier-1 Fashion & Try-On YouTube Creators (Direct Emails)",
    description:
      "Daily updated index of 3k–120k unsigned fashion, styling, and try-on YouTube creators outperforming their channel median by 5x–150x.",
    usDescription:
      "English-speaking US & European micro fashion YouTubers breaking out with lookbooks, capsule wardrobes, and try-on hauls.",
    buyerTip:
      "Pair a 60-second integrated lookbook mention with a tracked discount code — rising fashion creators often over-deliver with pinned links across Shorts and Long-Form.",
  },
  {
    slug: "home-desk-setup",
    name: "Home & Desk Setup",
    headline: "Rising Home, Desk Setup & EDC YouTube Creators",
    usHeadline: "US & Tier-1 Desk Setup & Home Tech YouTubers to Sponsor",
    description:
      "Spot rising 3k–120k desk setup, minimalist workspace, smart home, and everyday carry YouTube creators hitting breakout views. 100% free with direct emails.",
    usDescription:
      "High-AOV US & Tier-1 desk setup, workspace gear, and home upgrade micro-YouTubers — prime partners for monitors, chairs, peripherals, and lighting brands.",
    buyerTip:
      "Desk tour videos have some of the highest click-through rates on YouTube descriptions because viewers actively shop every item shown on screen.",
  },
  {
    slug: "personal-finance",
    name: "Personal Finance",
    headline: "Rising Personal Finance & Investing YouTube Creators",
    usHeadline: "US & Tier-1 Personal Finance Micro-YouTubers (Direct Emails)",
    description:
      "Daily radar of rising 3k–120k personal finance, budgeting, side-hustle, and investing YouTube channels hitting outlier views — free emails & CSV.",
    usDescription:
      "Unsigned US & Tier-1 personal finance YouTube creators breaking out right now — ideal for fintech apps, brokerages, tax tools, and SaaS.",
    buyerTip:
      "Personal finance commands top YouTube CPMs; partnering with a rising 10k–40k channel before agency representation locks in 3x–5x better unit economics.",
  },
  {
    slug: "indie-dev-saas",
    name: "Indie Dev & SaaS",
    headline: "Rising Indie Dev, iOS & SaaS YouTube Creators",
    usHeadline: "US & Tier-1 Indie Hacker & SaaS Builder YouTubers",
    description:
      "Daily radar of rising 3k–120k build-in-public founders, SwiftUI / Cursor developers, and micro-SaaS YouTube creators hitting outlier views.",
    usDescription:
      "Unsigned US & Tier-1 indie hacker and app developer YouTubers breaking out right now — high-trust partners for dev tools, hosting, and AI APIs.",
    buyerTip:
      "Build-in-public audiences skew heavily toward founders and engineers with corporate cards — even a 5k-view video can drive dozens of paid B2B trials.",
  },
];

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getNicheDef(slug: string): NicheSeoDef | undefined {
  return NICHE_DEFS.find((n) => n.slug === slug);
}

export function getNicheSlugByName(name: string): string {
  const found = NICHE_DEFS.find(
    (n) => n.name.toLowerCase() === name.toLowerCase()
  );
  return found ? found.slug : slugifyText(name);
}

export interface ArchivedCreator extends CreatorRecord {
  slug: string;
  firstSeenDate?: string;
  lastSeenDate?: string;
}

let cachedArchive: ArchivedCreator[] | null = null;

export function getArchivedCreators(): ArchivedCreator[] {
  if (cachedArchive) return cachedArchive;

  const snap = snapshotData as CreatorSnapshot;
  const archiveList = (
    (archiveData as { creators?: CreatorRecord[] }).creators || []
  );

  // Merge latest snapshot on top of cumulative archive by channel id
  const byId = new Map<string, CreatorRecord & { firstSeenDate?: string; lastSeenDate?: string }>();
  for (const c of archiveList) {
    byId.set(c.id, { ...c });
  }
  for (const c of snap.creators) {
    const prev = byId.get(c.id);
    byId.set(c.id, {
      ...c,
      firstSeenDate: prev?.firstSeenDate || snap.editionDate,
      lastSeenDate: snap.editionDate,
    });
  }

  const usedSlugs = new Set<string>();
  const merged: ArchivedCreator[] = [];

  for (const rec of byId.values()) {
    const handleClean = slugifyText(rec.handle || "");
    const nameClean = slugifyText(rec.name || "");
    const idTail = rec.id.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toLowerCase();
    let base = handleClean || nameClean || `creator-${idTail}`;
    if (base.length < 2) base = `creator-${idTail}`;
    let slug = base;
    if (usedSlugs.has(slug)) {
      slug = `${base}-${idTail}`;
    }
    let counter = 2;
    while (usedSlugs.has(slug)) {
      slug = `${base}-${counter}`;
      counter += 1;
    }
    usedSlugs.add(slug);
    merged.push({ ...rec, slug });
  }

  merged.sort((a, b) => b.outlierScore - a.outlierScore || b.breakoutViews - a.breakoutViews);
  cachedArchive = merged;
  return merged;
}

export function getCreatorBySlug(slug: string): ArchivedCreator | undefined {
  return getArchivedCreators().find((c) => c.slug === slug);
}

export function getCreatorSlugMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const c of getArchivedCreators()) {
    map[c.id] = c.slug;
  }
  return map;
}

export function getNicheCreators(nicheName: string, tier1Only = false): ArchivedCreator[] {
  return getArchivedCreators().filter((c) => {
    if (c.niche.toLowerCase() !== nicheName.toLowerCase()) return false;
    if (tier1Only && !TIER1_COUNTRIES.has(c.country)) return false;
    return true;
  });
}

export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function getEstFairRate(c: {
  estFairRate?: { low: number; high: number; cpmBasis: string };
  medianViews: number;
  format: string;
}): { low: number; high: number; cpmBasis: string } {
  if (c.estFairRate) return c.estFairRate;
  const k = c.medianViews / 1000;
  const isShort = c.format.toLowerCase().includes("short");
  if (isShort) {
    const low = Math.max(50, Math.round((k * 3) / 10) * 10);
    const high = Math.max(low + 80, Math.round((k * 8) / 10) * 10);
    return { low, high, cpmBasis: "$3–$8 RPM (Shorts)" };
  }
  const low = Math.max(100, Math.round((k * 15) / 10) * 10);
  const high = Math.max(low + 80, Math.round((k * 30) / 10) * 10);
  return { low, high, cpmBasis: "$15–$30 RPM (Long-Form)" };
}
