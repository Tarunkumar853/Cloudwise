import Link from "next/link";
import { ArrowRight, CheckCircle2, CloudCog, IndianRupee, ShieldCheck, TrendingUp } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { formatIndianRupees } from "@/lib/cost-engine";
import { generateRecommendations } from "@/lib/recommendation-engine";
import { getWorkload } from "@/lib/supabase";
import type { SavedWorkload } from "@/lib/workload";

// This page reads a workload ID from the URL and then fetches its saved data.
// It therefore needs request-time rendering when cacheComponents is enabled.
export const instant = false;

type RecommendationsPageProps = {
  searchParams: Promise<{ workloadId?: string }>;
};

function getRecommendation(workload: SavedWorkload) {
  const recommendation = generateRecommendations(workload);
  const peakInProfile = Math.max(...workload.trafficProfile.map((item) => item.requests));

  return {
    model: recommendation.cheapestSuitableOption.label,
    modelDescription: recommendation.explanation,
    projectedCost: recommendation.cheapestSuitableOption.totalMonthlyCost,
    savings: recommendation.savingsComparedWithOnDemandIaas,
    peakInProfile,
  };
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return <DashboardShell><div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"><CloudCog className="mx-auto text-indigo-600" size={34} /><h2 className="mt-4 text-2xl font-bold text-slate-900">{title}</h2><p className="mt-3 text-sm leading-6 text-slate-500">{description}</p><Link href="/workload" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">Create workload analysis <ArrowRight size={16} /></Link></div></DashboardShell>;
}

export default async function RecommendationsPage({ searchParams }: RecommendationsPageProps) {
  const { workloadId } = await searchParams;
  if (!workloadId) return <EmptyState title="Start with a workload" description="Recommendations are calculated from a saved workload. Complete the workload form first so the result reflects your requirements." />;

  let workload: SavedWorkload | null;
  try {
    workload = await getWorkload(workloadId);
  } catch {
    return <EmptyState title="We could not load this workload" description="Check your Supabase connection and try opening the saved analysis again." />;
  }

  if (!workload) return <EmptyState title="Workload not found" description="This analysis may have been removed, or Supabase is not configured in this environment." />;

  const recommendation = getRecommendation(workload);
  const chartMaximum = Math.max(1, recommendation.peakInProfile);

  return (
    <DashboardShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-semibold text-indigo-600">ANALYSIS COMPLETE</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">Recommendation for {workload.name}</h2><p className="mt-2 text-sm text-slate-500">Created {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(workload.createdAt))}</p></div>
          <div className="flex flex-wrap gap-3"><Link href={`/comparison?workloadId=${encodeURIComponent(workload.id)}`} className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">View cost comparison</Link><Link href="/workload" className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">Analyze another workload</Link></div>
        </section>

        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white md:p-8"><p className="text-xs font-bold tracking-wider text-indigo-100">RECOMMENDED CLOUD MODEL</p><div className="mt-4 flex flex-wrap items-center gap-4"><CloudCog size={34} /><h3 className="text-3xl font-extrabold">{recommendation.model}</h3><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{workload.applicationType} workload</span></div><p className="mt-4 max-w-2xl text-sm leading-6 text-indigo-100">{recommendation.modelDescription}</p></section>

        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <article className="rounded-2xl border border-slate-200 bg-white p-5"><IndianRupee className="text-indigo-600" size={21} /><p className="mt-4 text-xs font-semibold text-slate-500">Estimated monthly cost</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{formatIndianRupees(recommendation.projectedCost)}</p><p className="mt-2 text-xs text-slate-400">Includes compute, storage, and data transfer from the fixed rate card.</p></article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5"><TrendingUp className="text-emerald-600" size={21} /><p className="mt-4 text-xs font-semibold text-slate-500">Saving versus on-demand IaaS</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{formatIndianRupees(recommendation.savings)}</p><p className="mt-2 text-xs text-slate-400">See the comparison for every cost component and option.</p></article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5"><ShieldCheck className="text-violet-600" size={21} /><p className="mt-4 text-xs font-semibold text-slate-500">Reliability profile</p><p className="mt-2 text-2xl font-extrabold capitalize text-slate-900">{workload.needsHighAvailability}</p><p className="mt-2 text-xs text-slate-400">High availability requested: {workload.needsHighAvailability === "yes" ? "yes" : "no"}.</p></article>
        </section>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7 lg:col-span-3"><h3 className="font-bold text-slate-900">Traffic pattern used</h3><p className="mt-1 text-sm text-slate-500">24-hour profile, with a maximum of {recommendation.peakInProfile.toLocaleString("en-IN")} requests per hour.</p><div className="mt-8 flex h-44 items-end gap-1.5" aria-label="Hourly traffic bar chart">{workload.trafficProfile.map((hour) => <div key={hour.hour} className="group flex h-full flex-1 items-end" title={`${hour.hour.toString().padStart(2, "0")}:00 — ${hour.requests.toLocaleString("en-IN")} requests`}><div className="w-full rounded-t bg-indigo-500 transition group-hover:bg-indigo-700" style={{ height: `${Math.max(2, (hour.requests / chartMaximum) * 100)}%` }} /></div>)}</div><div className="mt-2 flex justify-between text-[10px] text-slate-400"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div></article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7 lg:col-span-2"><h3 className="font-bold text-slate-900">Why this recommendation?</h3><ul className="mt-5 space-y-4 text-sm leading-6 text-slate-600"><li className="flex gap-3"><CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} />{workload.needsAutoScaling === "yes" ? "Automatic scaling is required, so elastic capacity is prioritised." : "Fixed capacity is acceptable, so the plan can favour predictable compute."}</li><li className="flex gap-3"><CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} />{workload.needsManagedServices === "yes" ? "Managed services reduce the operational work for your team." : "You selected more infrastructure control instead of managed services."}</li><li className="flex gap-3"><CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} />{workload.needsHighAvailability === "yes" ? "Deploy across availability zones and use health checks for resilience." : "A single-zone deployment can reduce cost while the availability requirement is lower."}</li></ul></article>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7"><h3 className="font-bold text-slate-900">Explainable calculation</h3><p className="mt-2 text-sm leading-6 text-slate-500">This recommendation uses the fixed CloudWise rate card: hourly instances are sized at 70% target utilisation, traffic repeats for 30 days, and storage plus data transfer are added separately. Reserved IaaS is billed for all 720 monthly hours at a 40% discount.</p></section>
      </div>
    </DashboardShell>
  );
}
