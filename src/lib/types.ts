export type AgencyStatus = "unsigned_direct" | "likely_unsigned" | "managed";

export interface BreakoutVideo {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
}

export interface CreatorRecord {
  id: string;
  name: string;
  handle: string;
  channelUrl: string;
  avatar: string;
  niche: string;
  country: string;
  platform: string;
  subscribers: number;
  medianViews: number;
  breakoutViews: number;
  outlierScore: number;
  viewsToSubs: number;
  engagementRate: number;
  agencyStatus: AgencyStatus;
  publicEmail: string | null;
  scoutScore: number;
  breakoutVideo: BreakoutVideo;
  hookArchetype: string;
  hookInsight: string;
}

export interface CreatorSnapshot {
  generatedAt: string;
  source: string;
  quotaUsed: number;
  totalCreators: number;
  unsignedCount: number;
  directEmailCount: number;
  maxOutlier: number;
  niches: string[];
  creators: CreatorRecord[];
}
