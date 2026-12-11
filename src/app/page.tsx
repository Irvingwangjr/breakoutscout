import youtubeData from "../../data/creators_snapshot.json";
import bilibiliData from "../../data/bilibili_snapshot.json";
import { BreakoutScoutApp } from "@/components/BreakoutScoutApp";
import type { CreatorSnapshot } from "@/lib/types";

function maskEmailServer(email: string | null): string | null {
  if (!email) return null;
  const [user, domain] = email.split("@");
  if (!domain) return "•••@•••";
  return `${user.slice(0, 2)}•••@${domain}`;
}

function redactSnapshot(raw: CreatorSnapshot): CreatorSnapshot {
  return {
    ...raw,
    creators: raw.creators.map((c) =>
      c.rank <= 30
        ? c
        : {
            ...c,
            publicEmail: maskEmailServer(c.publicEmail),
            emailMasked: Boolean(c.publicEmail),
          }
    ),
  };
}

export default function HomePage() {
  const youtubeSnapshot = redactSnapshot(youtubeData as CreatorSnapshot);
  const bilibiliSnapshot = redactSnapshot(bilibiliData as CreatorSnapshot);

  return (
    <BreakoutScoutApp
      youtube={youtubeSnapshot}
      bilibili={bilibiliSnapshot}
    />
  );
}
