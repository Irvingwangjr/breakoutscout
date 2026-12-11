"use client";

import posthog from "posthog-js";

export const SITE_SLUG = "breakoutscout-web";
export const POSTHOG_KEY =
  process.env.NEXT_PUBLIC_POSTHOG_KEY ||
  "phc_wuxeoVZSA3twTB3ddU3UYkeCtrNi8eLyspp3ybBCTduc";

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  try {
    posthog.init(POSTHOG_KEY, {
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
    });
    posthog.register({ app: SITE_SLUG, platform: "web" });
  } catch {
    // Non-fatal
  }
}

export function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean>
) {
  if (typeof window === "undefined") return;
  try {
    posthog.capture(eventName, { app: SITE_SLUG, ...properties });
  } catch {
    // Non-fatal
  }
}
