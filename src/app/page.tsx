import youtubeData from "../../data/creators_snapshot.json";
import bilibiliData from "../../data/bilibili_snapshot.json";
import { BreakoutScoutApp } from "@/components/BreakoutScoutApp";
import type { CreatorSnapshot } from "@/lib/types";

const FREE_UNMASKED_EMAIL_LIMIT = 5;

function maskEmailServer(email: string | null): string | null {
  if (!email) return null;
  const [user, domain] = email.split("@");
  if (!domain) return "•••@•••";
  return `${user.slice(0, 2)}•••@${domain}`;
}

function sanitizeAndSlimSnapshot(raw: CreatorSnapshot): CreatorSnapshot {
  let revealedEmails = 0;
  return {
    ...raw,
    creators: raw.creators.map((c) => {
      // Reveal only the first 5 public emails per platform as free verification samples; mask all others server-side
      let publicEmail = c.publicEmail;
      let emailMasked = false;
      if (publicEmail) {
        if (revealedEmails < FREE_UNMASKED_EMAIL_LIMIT) {
          revealedEmails += 1;
        } else {
          publicEmail = maskEmailServer(publicEmail);
          emailMasked = true;
        }
      }

      // Slim recentHistory (drop redundant long video titles from initial SSR payload to keep HTML fast & lean)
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
        publicEmail,
        emailMasked,
        recentHistory: slimHistory,
      };
    }),
  };
}

export default function HomePage() {
  const youtubeSnapshot = sanitizeAndSlimSnapshot(youtubeData as CreatorSnapshot);
  const bilibiliSnapshot = sanitizeAndSlimSnapshot(bilibiliData as CreatorSnapshot);

  return (
    <BreakoutScoutApp
      youtube={youtubeSnapshot}
      bilibili={bilibiliSnapshot}
    />
  );
}
