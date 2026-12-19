import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";

export function InformationalPage({ title, description, nextStep }: { title: string; description: string; nextStep: string }) {
  return (
    <DashboardShell>
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Wrench size={23} /></div>
        <h2 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
        <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">This page is intentionally read-only for now: it has no inactive controls or simulated results. {nextStep}</p>
        <Link href="/workload" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">Open workload analysis <ArrowRight size={16} /></Link>
      </div>
    </DashboardShell>
  );
}
