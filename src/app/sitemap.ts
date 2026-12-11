import type { MetadataRoute } from "next";
import { getArchivedCreators, NICHE_DEFS } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/tools/youtube-outlier-calculator`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  // Niche & US Tier-1 commercial leaderboard pages
  for (const n of NICHE_DEFS) {
    entries.push(
      {
        url: `${SITE_URL}/niches/${n.slug}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.85,
      },
      {
        url: `${SITE_URL}/niches/${n.slug}/us`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.85,
      }
    );
  }

  // Ever-growing permanent YouTube creator profile pages
  for (const c of getArchivedCreators()) {
    entries.push({
      url: `${SITE_URL}/creator/${c.slug}`,
      lastModified: c.lastSeenDate ? new Date(c.lastSeenDate) : now,
      changeFrequency: "weekly",
      priority: 0.75,
    });
  }

  return entries;
}
