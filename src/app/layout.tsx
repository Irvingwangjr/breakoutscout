import type { Metadata } from "next";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import "./globals.css";

const SITE_URL = "https://breakoutscout.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BreakoutScout — 100% Free Rising YouTube Creator & Viral Outlier Radar",
    template: "%s | BreakoutScout",
  },
  description:
    "100% free daily radar scanning YouTube for 3k–120k unsigned creators hitting 10x–500x outlier views. Includes 12-video trajectories, direct public emails, full CSV export, and a free daily email digest.",
  alternates: { canonical: "/" },
  keywords: [
    "rising creator scouting tool",
    "unsigned YouTube creators",
    "viral outlier video tracker",
    "UGC agency creator discovery",
    "free Modash alternative for rising creators",
    "BreakoutScout",
  ],
  openGraph: {
    title: "BreakoutScout — 100% Free Daily Rising YouTube Creator Radar",
    description:
      "Spot 3k–120k unsigned YouTube creators hitting 10x–500x outlier views before agencies sign them. 100% free — direct emails, full CSV export, and daily digest.",
    url: SITE_URL,
    siteName: "BreakoutScout",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BreakoutScout — 100% Free Daily Rising YouTube Creator Radar",
    description:
      "Daily scan of 3k–120k unsigned YouTube creators hitting 10x–500x outlier views. 100% free with direct emails & full CSV.",
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "BreakoutScout",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: SITE_URL,
  description:
    "100% free daily rising creator & viral outlier radar tracking 3k–120k YouTube channels with exact same-format Outlier Scores, unsigned agency detection, direct public emails, and full CSV export.",
  offers: {
    "@type": "Offer",
    name: "100% Free Daily Radar & Email Digest",
    price: "0",
    priceCurrency: "USD",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
      </head>
      <body className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
        {children}
        <AnalyticsProvider />
      </body>
    </html>
  );
}
