import Link from "next/link";
import { Activity, ArrowRight } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { ElasticitySimulator } from "@/components/elasticity-simulator";
import { getSavedWorkloads } from "@/lib/supabase";
import type { SavedWorkload } from "@/lib/workload";

export const instant = false;

export default async function SimulatorPage() {
  let workloads: SavedWorkload[];
  let workloadError: string | null = null;
  try {
    workloads = await getSavedWorkloads();
  } catch (error) {
    workloads = [];
    workloadError = error instanceof Error
      ? error.message
      : "An unexpected error occurred while loading saved workloads.";
  }

  if (workloadError) {
    return <DashboardShell><section role="alert" className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm"><h2 className="text-2xl font-bold text-slate-900">Could not load saved workloads</h2><p className="mt-3 text-sm leading-6 text-rose-700">{workloadError}</p><p className="mt-3 text-sm leading-6 text-slate-500">Check your Supabase configuration and workload table permissions, then reload this page.</p><Link href="/simulator" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">Retry loading workloads <ArrowRight size={16} /></Link></section></DashboardShell>;
  }

  if (workloads.length === 0) {
    return <DashboardShell><div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"><Activity className="mx-auto text-indigo-600" size={34} /><h2 className="mt-4 text-2xl font-bold text-slate-900">Create a workload before simulating</h2><p className="mt-3 text-sm leading-6 text-slate-500">The simulator needs a saved 24-hour traffic profile to calculate instance availability, SLA breaches, and infrastructure cost.</p><Link href="/workload" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">Create workload analysis <ArrowRight size={16} /></Link></div></DashboardShell>;
  }

  return <DashboardShell><ElasticitySimulator workloads={workloads} /></DashboardShell>;
}
