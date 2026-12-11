import type { Metadata } from "next";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import "./globals.css";

const SITE_URL = "https://breakoutscout.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BreakoutScout — Rising Unsigned Creator & Viral Outlier Radar",
    template: "%s | BreakoutScout",
  },
  description:
    "Spot 5k–85k rising creators hitting 5x–50x breakout videos before agencies sign them. Live Outlier Scores, unsigned agency signals, public business emails, and hook teardowns for MCNs, UGC agencies, and DTC brands.",
  alternates: { canonical: "/" },
  keywords: [
    "rising creator scouting tool",
    "unsigned YouTube creators",
    "viral outlier video tracker",
    "UGC agency creator discovery",
    "Modash alternative for rising creators",
    "BreakoutScout",
  ],
  openGraph: {
    title: "BreakoutScout — Rising Unsigned Creator & Outlier Radar",
    description:
      "Find 5k–85k high-velocity creators with 10x breakout videos before big agencies sign them. Starting at $49/mo.",
    url: SITE_URL,
    siteName: "BreakoutScout",
    type: "website",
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
    "B2B Rising Creator & Viral Outlier Intelligence SaaS tracking 5k–85k creators with breakout video multiples (Outlier Score), unsigned agency detection, and public business email extraction.",
  offers: [
    { "@type": "Offer", name: "Daily Top 100 Free", price: "0", priceCurrency: "USD" },
    { "@type": "Offer", name: "Early Bird Pro", price: "9", priceCurrency: "USD" },
    { "@type": "Offer", name: "Today's Full CSV Pack", price: "19", priceCurrency: "USD" },
  ],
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
