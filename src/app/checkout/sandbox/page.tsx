import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";

export default async function SandboxCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; amount?: string; interval?: string }>;
}) {
  const sp = await searchParams;
  const plan =
    sp.plan === "full_csv_pack" ? "Today's Full CSV + Emails Pack" : "Early Bird Pro";
  const amount = sp.amount || (sp.plan === "full_csv_pack" ? "9.00" : "19.00");
  const interval = sp.interval === "once" ? "one-time" : "/ month";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-16 text-foreground">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="size-3.5" />
          Creem MoR Sandbox · Early-Bird Checkout
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{plan}</h1>
        <p className="mt-1 font-mono text-3xl font-extrabold text-foreground">
          ${amount}
          <span className="ml-1 text-sm font-normal text-muted-foreground">{interval}</span>
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Serverless checkout is running in sandbox mode. Set your Creem Product IDs in Vercel
          Environment Variables to accept live USD/EUR card and Apple Pay checkout immediately.
        </p>

        <div className="mt-6 space-y-2 rounded-2xl border border-border bg-muted/40 p-4 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>Complete Daily Top 100 CSV across 8 niches</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>Unmasked public business emails &amp; Sellbird outreach columns</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>Daily automated refresh at 06:00 UTC</span>
          </div>
        </div>

        <Link
          href="/"
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <ArrowLeft className="size-4" />
          Back to Daily Top 100
        </Link>
      </div>
    </div>
  );
}
