import snapshotData from "../../data/creators_snapshot.json";
import { BreakoutScoutApp } from "@/components/BreakoutScoutApp";
import type { CreatorSnapshot } from "@/lib/types";

export default function HomePage() {
  return <BreakoutScoutApp snapshot={snapshotData as CreatorSnapshot} />;
}
