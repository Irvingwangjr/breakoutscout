import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getNicheCreators,
  getNicheDef,
  NICHE_DEFS,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import snapshotData from "../../../../data/creators_snapshot.json";
import { NicheLeaderboardView } from "@/components/NicheLeaderboardView";

export const dynamicParams = false;

export function generateStaticParams() {
  return NICHE_DEFS.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const def = getNicheDef(slug);
  if (!def) return {};
  return {
    title: `${def.headline} (${snapshotData.editionDate})`,
    description: def.description,
    alternates: { canonical: `/niches/${def.slug}` },
    openGraph: {
      title: `${def.headline} | BreakoutScout`,
      description: def.description,
      url: `${SITE_URL}/niches/${def.slug}`,
      type: "website",
    },
  };
}

export default async function NicheLeaderboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const def = getNicheDef(slug);
  if (!def) notFound();

  const creators = getNicheCreators(def.name, false);
  return (
    <NicheLeaderboardView
      def={def}
      creators={creators}
      tier1Only={false}
      editionDate={snapshotData.editionDate}
    />
  );
}
