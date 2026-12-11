"use client";

import { useState } from "react";
import { Check, Copy, Mail, Sparkles } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export function CopyPitchBox({
  pitch,
  creatorName,
}: {
  pitch: string;
  creatorName: string;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pitch);
      setCopied(true);
      trackEvent("seo_profile_pitch_copied", { creatorName });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };
  return (
    <div className="rounded-2xl border border-border bg-muted/35 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-foreground">
          1-Click Personalized Sponsorship Outreach Pitch
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground hover:bg-muted"
        >
          {copied ? (
            <Check className="size-3.5 text-emerald-500" />
          ) : (
            <Copy className="size-3.5" />
          )}
          {copied ? "Copied!" : "Copy Pitch"}
        </button>
      </div>
      <pre className="mt-2.5 whitespace-pre-wrap rounded-xl border border-border bg-background p-3 font-sans text-xs leading-relaxed text-muted-foreground">
        {pitch}
      </pre>
    </div>
  );
}

export function CompactDigestBox({
  defaultNiche = "ALL",
  heading = "Get tomorrow's 10×+ rising YouTube creators in your inbox (100% free)",
}: {
  defaultNiche?: string;
  heading?: string;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          niche: defaultNiche,
          lang: "en",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        trackEvent("daily_digest_subscribed", {
          placement: "seo_page",
          niche: defaultNiche,
          lang: "en",
        });
        setFeedback({ ok: true, text: data.message || "Sent! Check your inbox." });
        setEmail("");
      } else {
        setFeedback({ ok: false, text: data.error || "Please check your email." });
      }
    } catch {
      setFeedback({ ok: false, text: "Network error — please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/[0.08] via-sky-500/[0.05] to-transparent p-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-300">
            <Sparkles className="size-3.5" />
            100% Free Daily Email Digest
          </div>
          <p className="mt-1 text-sm font-bold text-foreground">{heading}</p>
        </div>
        <form onSubmit={onSubmit} className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="h-9 w-56 rounded-full border border-border bg-background px-3.5 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-bold text-background hover:opacity-90 disabled:opacity-60"
          >
            <Mail className="size-3.5" />
            {busy ? "Sending…" : "Send Today's Top 10"}
          </button>
        </form>
      </div>
      {feedback && (
        <p
          className={`mt-2.5 text-xs font-semibold ${
            feedback.ok
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </section>
  );
}
