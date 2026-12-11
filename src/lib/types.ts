export type AgencyStatus = "unsigned_direct" | "likely_unsigned" | "managed";

export interface BreakoutVideo {
  id: string;
  title: string;
  titleZh?: string;
  url: string;
  thumbnail: string;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
  durationSec?: number;
  isShort?: boolean;
}

export interface RecentVideoPoint {
  id: string;
  title: string;
  views: number;
  publishedAt: string;
  isShort: boolean;
  isBreakout: boolean;
}

export interface HookTrend {
  archetype: string;
  count: number;
  avgOutlier: number;
  maxOutlier: number;
}

export interface BiliStats {
  coins: number;
  favorites: number;
  likes: number;
  replies: number;
}

export interface CreatorSocials {
  instagram?: string | null;
  tiktok?: string | null;
  linktree?: string | null;
}

export interface EstFairRate {
  low: number;
  high: number;
  cpmBasis: string;
}

export interface CreatorRecord {
  rank: number;
  id: string;
  name: string;
  handle: string;
  channelUrl: string;
  avatar: string;
  niche: string;
  nicheZh?: string;
  subNiche?: string;
  country: string;
  platform: "YouTube" | "Bilibili";
  format: string;
  subscribers: number;
  medianViews: number;
  breakoutViews: number;
  outlierScore: number;
  viewsToSubs: number;
  engagementRate: number;
  uploadsLast30d?: number;
  estFairRate?: EstFairRate;
  socials?: CreatorSocials;
  biliStats?: BiliStats;
  agencyStatus: AgencyStatus;
  publicEmail: string | null;
  emailMasked?: boolean;
  scoutScore: number;
  isNewToday?: boolean;
  subsDelta?: number | null;
  breakoutVideo: BreakoutVideo;
  recentHistory: RecentVideoPoint[];
  hookArchetype: string;
  hookArchetypeZh?: string;
  hookInsight: string;
  hookInsightZh?: string;
}

export interface CreatorSnapshot {
  editionDate: string;
  generatedAt: string;
  source: string;
  quotaUsed?: number;
  durationSec?: number;
  totalCreators: number;
  unsignedCount: number;
  directEmailCount: number;
  shortsCount?: number;
  maxOutlier: number;
  niches: string[];
  hookTrends?: HookTrend[];
  creators: CreatorRecord[];
}
