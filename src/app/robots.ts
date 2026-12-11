import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Googlebot",
          "Google-Extended",
        ],
        allow: "/",
      },
    ],
    sitemap: "https://breakoutscout.vercel.app/sitemap.xml",
  };
}
