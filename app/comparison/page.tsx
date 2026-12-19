import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleAlert, Coins, Database, HardDrive, ReceiptIndianRupee } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { calculateCostComparison, formatIndianRupees } from "@/lib/cost-engine";
import { getWorkload } from "@/lib/supabase";

export const instant = false;

type ComparisonPageProps = { searchParams: Promise<{ workloadId?: string }> };

function EmptyState({ title, description }: { title: string; description: string }) {
  return <DashboardShell><div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"><Coins className="mx-auto text-indigo-600" size={34} /><h2 className="mt-4 text-2xl font-bold text-slate-900">{title}</h2><p className="mt-3 text-sm leading-6 text-slate-500">{description}</p><Link href="/workload" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">Create workload analysis <ArrowRight size={16} /></Link></div></DashboardShell>;
}

export default async function ComparisonPage({ searchParams }: ComparisonPageProps) {
  const { workloadId } = await searchParams;
  if (!workloadId) return <EmptyState title="Start with a workload" description="Cost comparison uses the saved 24-hour traffic profile, active-user count, storage, and data transfer from a workload analysis." />;

  const workload = await getWorkload(workloadId).catch(() => null);
  if (!workload) return <EmptyState title="Workload not found" description="Check your Supabase connection, then open the Cost Comparison link from a saved recommendation." />;

  let comparison;
  try {
    comparison = calculateCostComparison(workload);
  } catch (error) {
    return <EmptyState title="This workload has invalid cost inputs" description={error instanceof Error ? error.message : "Please update the workload with valid values."} />;
  }

  const cheapest = comparison.cheapestSuitableOption;

  return (
    <DashboardShell>
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold text-indigo-600">FIXED RATE CARD · 30-DAY ESTIMATE</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">Cost comparison for {workload.name}</h2><p className="mt-2 text-sm text-slate-500">Uses {workload.storageGb.toLocaleString("en-IN")} GB storage and {workload.dataTransferOutGb.toLocaleString("en-IN")} GB data transfer out per month.</p></div><Link href={`/recommendations?workloadId=${encodeURIComponent(workload.id)}`} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">Back to recommendations</Link></section>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 md:p-6"><div className="flex flex-wrap items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white"><CheckCircle2 size={22} /></span><div><p className="text-xs font-bold tracking-wider text-emerald-700">CHEAPEST SUITABLE OPTION</p><h3 className="mt-1 text-xl font-extrabold text-emerald-950">{cheapest.label} — {formatIndianRupees(cheapest.totalMonthlyCost)}/month</h3><p className="mt-2 text-sm leading-6 text-emerald-800">{cheapest.suitabilityReason} {cheapest.computeDescription}</p></div></div></section>

        <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="min-w-[850px] w-full border-collapse text-left"><thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-5 font-bold">Option</th><th className="p-5 font-bold">Monthly compute</th><th className="p-5 font-bold">Storage</th><th className="p-5 font-bold">Data transfer</th><th className="p-5 font-bold">Total/month</th><th className="p-5 font-bold">Suitability</th></tr></thead><tbody>{comparison.options.map((option) => { const isCheapest = option.id === cheapest.id; return <tr key={option.id} className={`border-b border-slate-100 last:border-0 ${isCheapest ? "bg-indigo-50/60" : ""}`}><td className="p-5"><p className="font-bold text-slate-900">{option.label}{isCheapest && <span className="ml-2 rounded-full bg-indigo-600 px-2 py-1 text-[10px] uppercase tracking-wide text-white">Best fit</span>}</p><p className="mt-1 max-w-56 text-xs leading-5 text-slate-500">{option.computeDescription}</p></td><td className="p-5 text-sm font-semibold text-slate-700">{formatIndianRupees(option.computeCost)}</td><td className="p-5 text-sm text-slate-600">{formatIndianRupees(option.storageCost)}</td><td className="p-5 text-sm text-slate-600">{formatIndianRupees(option.dataTransferCost)}</td><td className="p-5 text-base font-extrabold text-slate-900">{formatIndianRupees(option.totalMonthlyCost)}</td><td className="p-5"><p className={`flex items-start gap-2 text-xs leading-5 ${option.isSuitable ? "text-emerald-700" : "text-amber-700"}`}>{option.isSuitable ? <CheckCircle2 className="mt-0.5 shrink-0" size={16} /> : <CircleAlert className="mt-0.5 shrink-0" size={16} />}{option.suitabilityReason}</p></td></tr>; })}</tbody></table></section>

        <section className="grid grid-cols-1 gap-5 md:grid-cols-3"><article className="rounded-2xl border border-slate-200 bg-white p-5"><ReceiptIndianRupee className="text-indigo-600" size={21} /><h3 className="mt-4 font-bold text-slate-900">Compute</h3><p className="mt-2 text-sm leading-6 text-slate-500">IaaS and PaaS calculate instances from requests/second ÷ (capacity × 70%), rounded up with a minimum of one instance.</p></article><article className="rounded-2xl border border-slate-200 bg-white p-5"><HardDrive className="text-violet-600" size={21} /><h3 className="mt-4 font-bold text-slate-900">Storage</h3><p className="mt-2 text-sm leading-6 text-slate-500">Every option includes {formatIndianRupees(2)} per GB/month, calculated separately from compute.</p></article><article className="rounded-2xl border border-slate-200 bg-white p-5"><Database className="text-emerald-600" size={21} /><h3 className="mt-4 font-bold text-slate-900">Data transfer</h3><p className="mt-2 text-sm leading-6 text-slate-500">Every option includes {formatIndianRupees(5)} per GB of monthly data transfer out, shown separately in the table.</p></article></section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7"><h3 className="font-bold text-slate-900">Fixed assumptions used</h3><ul className="mt-3 grid list-disc gap-2 pl-5 text-sm leading-6 text-slate-600 md:grid-cols-2"><li>70% target utilisation and at least one IaaS/PaaS instance every hour.</li><li>A one-hour scale-up delay pre-provisions for the following hour.</li><li>Hourly traffic repeats for 30 days (720 hours).</li><li>Reserved IaaS pays for peak planned capacity for all 720 hours at 40% off.</li></ul></section>
      </div>
    </DashboardShell>
  );
}
