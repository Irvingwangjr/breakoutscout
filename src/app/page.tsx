import snapshotData from "../../data/creators_snapshot.json";
import { BreakoutScoutApp } from "@/components/BreakoutScoutApp";
import type { CreatorSnapshot } from "@/lib/types";

function maskEmailServer(email: string | null): string | null {
  if (!email) return null;
  const [user, domain] = email.split("@");
  if (!domain) return "•••@•••";
  return `${user.slice(0, 2)}•••@${domain}`;
}

export default function HomePage() {
  const raw = snapshotData as CreatorSnapshot;
  // Server-side redaction: Top 30 free sample keeps full public emails; #31-#100 emails are masked before HTML/RSC serialization
  const safeSnapshot: CreatorSnapshot = {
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

  return <BreakoutScoutApp snapshot={safeSnapshot} />;
}
