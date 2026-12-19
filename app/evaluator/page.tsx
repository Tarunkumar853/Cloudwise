import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Calculator,
  Cloud,
  FolderOpen,
  Sparkles,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";

const features = [
  {
    title: "Workload Management",
    description: "Enter application requirements and save a 24-hour traffic profile.",
    href: "/workload",
    icon: Cloud,
  },
  {
    title: "Recommendations",
    description: "Review explainable deployment recommendations for a saved workload.",
    href: "/recommendations",
    icon: Sparkles,
  },
  {
    title: "Cost Comparison",
    description: "Compare monthly costs across supported cloud service models.",
    href: "/comparison",
    icon: Calculator,
  },
  {
    title: "Elasticity Simulator",
    description: "Compare dynamic scaling against fixed peak provisioning.",
    href: "/simulator",
    icon: Activity,
  },
  {
    title: "Saved Scenarios",
    description: "Explore the scenarios section of the project.",
    href: "/scenarios",
    icon: FolderOpen,
  },
];

export default function EvaluatorDashboardPage() {
  return (
    <DashboardShell>
      <div className="space-y-8">
        <section>
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-indigo-600">
            <Sparkles size={15} /> EVALUATOR WORKSPACE
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
            Welcome to CloudWise
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Explore the project modules below. Your evaluator sign-in gives access to the full application.
          </p>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link
                key={feature.href}
                href={feature.href}
                className="group rounded-2xl border border-slate-200/80 bg-white p-6 transition hover:border-indigo-200 hover:shadow-lg hover:shadow-slate-200/40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon size={21} />
                </span>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <h3 className="font-bold text-slate-900">{feature.title}</h3>
                  <ArrowUpRight size={17} className="text-slate-400 transition group-hover:text-indigo-600" />
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-500">{feature.description}</p>
              </Link>
            );
          })}
        </section>

        <p className="text-xs leading-5 text-slate-400">
          Start with Workload Management to save inputs before viewing recommendations or running a simulation.
        </p>
      </div>
    </DashboardShell>
  );
}
