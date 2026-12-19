import { DashboardShell } from "@/components/dashboard-shell";

export default function SimulatorLoading() {
  return (
    <DashboardShell>
      <section
        aria-busy="true"
        aria-live="polite"
        className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        role="status"
      >
        <p className="text-sm font-semibold text-slate-600">Loading saved workloads...</p>
        <p className="mt-2 text-sm text-slate-500">Preparing the elasticity simulator.</p>
      </section>
    </DashboardShell>
  );
}
