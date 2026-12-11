import youtubeData from "../../data/creators_snapshot.json";
import bilibiliData from "../../data/bilibili_snapshot.json";
import { BreakoutScoutApp } from "@/components/BreakoutScoutApp";
import { getCreatorSlugMap } from "@/lib/seo";
import type { CreatorSnapshot } from "@/lib/types";

function slimSnapshot(raw: CreatorSnapshot): CreatorSnapshot {
  return {
    ...raw,
    creators: raw.creators.map((c) => {
      // 100% Free & Open launch: expose all verified public business emails directly
      const slimHistory = (c.recentHistory || []).map((pt) => ({
        id: pt.id,
        title: "",
        views: pt.views,
        publishedAt: pt.publishedAt,
        isShort: pt.isShort,
        isBreakout: pt.isBreakout,
      }));

      return {
        ...c,
        emailMasked: false,
        recentHistory: slimHistory,
      };
    }),
  };
}

export default function HomePage() {
  const youtubeSnapshot = slimSnapshot(youtubeData as CreatorSnapshot);
  const bilibiliSnapshot = slimSnapshot(bilibiliData as CreatorSnapshot);
  const slugMap = getCreatorSlugMap();

  return (
    <BreakoutScoutApp
      youtube={youtubeSnapshot}
      bilibili={bilibiliSnapshot}
      slugMap={slugMap}
    />
  );
}
