import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";

export default async function SandboxCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; amount?: string }>;
}) {
  const sp = await searchParams;
  const plan = sp.plan === "agency_team" ? "Agency Team Radar" : "BreakoutScout Pro";
  const amount = sp.amount || "49.00";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-16 text-foreground">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="size-3.5" />
          Creem MoR Sandbox · Zero-Tax-Friction Checkout
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{plan}</h1>
        <p className="mt-1 font-mono text-3xl font-extrabold text-foreground">
          ${amount}
          <span className="ml-1 text-sm font-normal text-muted-foreground">/ month</span>
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Serverless checkout endpoint is live in sandbox mode. Once you bind your Creem
          Product IDs in Vercel Environment Variables, this redirects directly to live
          USD/EUR card &amp; Apple Pay checkout with automatic global tax handling.
        </p>

        <div className="mt-6 space-y-2 rounded-2xl border border-border bg-muted/40 p-4 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>Full rising creator database (all 4 niches + CSV export)</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>Direct creator business emails &amp; unsigned agency filter</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>Weekly breakout alert digest &amp; hook breakdowns</span>
          </div>
        </div>

        <Link
          href="/"
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <ArrowLeft className="size-4" />
          Back to Live Radar
        </Link>
      </div>
    </div>
  );
}
