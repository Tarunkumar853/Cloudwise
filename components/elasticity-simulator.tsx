"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, AlertTriangle, BarChart3, CheckCircle2, Gauge, Play, RefreshCw, TrendingDown } from "lucide-react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatIndianRupees } from "@/lib/cost-engine";
import { runElasticitySimulation, type ElasticitySimulation } from "@/lib/elasticity-simulator";
import { formatHour, type SavedWorkload } from "@/lib/workload";

function MetricCard({ label, value, note, tone = "indigo" }: { label: string; value: string; note: string; tone?: "indigo" | "emerald" | "amber" | "rose" }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Gauge size={20} /></div><p className="mt-4 text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p><p className="mt-2 text-xs leading-5 text-slate-400">{note}</p></article>;
}

function SimulatorResults({ simulation }: { simulation: ElasticitySimulation }) {
  const { metrics } = simulation;
  const chartData = simulation.hourlyResults.map((hour) => ({
    hour: formatHour(hour.hour),
    traffic: hour.requestsPerSecond,
    required: hour.requiredInstances,
    dynamic: hour.dynamicAvailableInstances,
    fixed: hour.fixedAvailableInstances,
  }));

  return <div className="mt-6 space-y-6">
    <section className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5 md:p-6"><div className="flex flex-wrap items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white"><Activity size={22} /></span><div><p className="text-xs font-bold tracking-wider text-indigo-700">SIMULATION CONFIGURATION</p><h3 className="mt-1 text-xl font-extrabold text-indigo-950">{simulation.vm.label} at 70% target utilisation</h3><p className="mt-2 max-w-3xl text-sm leading-6 text-indigo-800">Each instance serves up to {simulation.effectiveCapacityPerInstance.toLocaleString("en-IN")} req/s at the target. Dynamic scaling begins with one instance at 00:00; scale-up and scale-down decisions made after an hour affect the next hour.</p></div></div></section>

    <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Peak traffic" value={`${metrics.peakTraffic.toLocaleString("en-IN")} req/s`} note="Highest incoming hourly demand" /><MetricCard label="Maximum required" value={`${metrics.maximumRequiredInstances} instances`} note="Needed by the fixed plan" tone="emerald" /><MetricCard label="Dynamic instance-hours" value={metrics.dynamicProvisioningInstanceHours.toLocaleString("en-IN")} note="Total available instance-hours" tone="amber" /><MetricCard label="Fixed instance-hours" value={metrics.fixedProvisioningInstanceHours.toLocaleString("en-IN")} note="Peak capacity kept all day" tone="rose" /></section>

    <section className="grid grid-cols-1 gap-5 md:grid-cols-3"><MetricCard label="Over-provisioning" value={`${metrics.overProvisioningPercentage.toFixed(1)}%`} note="Extra fixed instance-hours versus dynamic" tone="amber" /><MetricCard label="SLA breach hours" value={metrics.slaBreachHours.toString()} note="Demand above dynamic available capacity" tone={metrics.slaBreachHours > 0 ? "rose" : "emerald"} /><MetricCard label="Monthly compute saving" value={formatIndianRupees(metrics.estimatedCostDifference)} note={`${metrics.percentageCostSaved.toFixed(1)}% lower than fixed provisioning`} tone="emerald" /></section>

    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2"><article className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7"><h3 className="font-bold text-slate-900">24-hour traffic</h3><p className="mt-1 text-sm text-slate-500">Incoming requests per second from the saved workload profile.</p><div className="mt-6 h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid stroke="#F0F1F5" vertical={false} /><XAxis dataKey="hour" tick={{ fill: "#94A3B8", fontSize: 10 }} interval={3} /><YAxis tick={{ fill: "#94A3B8", fontSize: 10 }} width={42} /><Tooltip /><Line type="monotone" dataKey="traffic" name="Traffic (req/s)" stroke="#635BFF" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div></article><article className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7"><h3 className="font-bold text-slate-900">Required versus available instances</h3><p className="mt-1 text-sm text-slate-500">Dynamic availability can lag one hour; fixed provisioning remains at peak capacity.</p><div className="mt-6 h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid stroke="#F0F1F5" vertical={false} /><XAxis dataKey="hour" tick={{ fill: "#94A3B8", fontSize: 10 }} interval={3} /><YAxis allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 10 }} width={32} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} /><Line type="stepAfter" dataKey="required" name="Required" stroke="#635BFF" strokeWidth={2.5} dot={false} /><Line type="stepAfter" dataKey="dynamic" name="Dynamic available" stroke="#F59E0B" strokeWidth={2.5} dot={false} /><Line type="stepAfter" dataKey="fixed" name="Fixed available" stroke="#18A999" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div></article></section>

    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2"><article className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7"><h3 className="font-bold text-slate-900">Infrastructure cost comparison</h3><div className="mt-6 space-y-5"><div><div className="flex justify-between text-sm"><span className="text-slate-600">Dynamic scaling</span><strong className="text-slate-900">{formatIndianRupees(metrics.dynamicMonthlyComputeCost)}/month</strong></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${metrics.fixedMonthlyComputeCost === 0 ? 0 : (metrics.dynamicMonthlyComputeCost / metrics.fixedMonthlyComputeCost) * 100}%` }} /></div></div><div><div className="flex justify-between text-sm"><span className="text-slate-600">Fixed provisioning</span><strong className="text-slate-900">{formatIndianRupees(metrics.fixedMonthlyComputeCost)}/month</strong></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-full rounded-full bg-emerald-500" /></div></div></div><p className="mt-5 text-xs leading-5 text-slate-500">Compute-only estimate: instance-hours × the selected shared IaaS hourly rate, repeated for 30 days. Storage and transfer do not change between scaling strategies.</p></article><article className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7"><h3 className="font-bold text-slate-900">How the scaler behaves</h3><ul className="mt-5 space-y-4 text-sm leading-6 text-slate-600"><li className="flex gap-3"><CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} />Required instances use <strong>ceil(req/s ÷ (instance capacity × 0.70))</strong>.</li><li className="flex gap-3"><AlertTriangle className="mt-0.5 shrink-0 text-amber-500" size={18} />New instances requested after an hour become available only in the following hour; a sudden rise can breach the SLA.</li><li className="flex gap-3"><TrendingDown className="mt-0.5 shrink-0 text-indigo-500" size={18} />{simulation.scaleDownExplanation}</li></ul></article></section>

    <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-200 p-5 md:p-7"><h3 className="font-bold text-slate-900">Hour-by-hour simulation</h3><p className="mt-1 text-sm text-slate-500">A breach occurs only when incoming demand exceeds the serving capacity available in that same hour.</p></div><table className="min-w-[1000px] w-full text-left"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-4">Hour</th><th className="p-4">Traffic</th><th className="p-4">Required</th><th className="p-4">Dynamic available</th><th className="p-4">Dynamic capacity</th><th className="p-4">Fixed available</th><th className="p-4">Fixed capacity</th><th className="p-4">SLA</th></tr></thead><tbody>{simulation.hourlyResults.map((hour) => <tr key={hour.hour} className={`border-t border-slate-100 text-sm ${hour.dynamicSlaBreached ? "bg-rose-50/70" : ""}`}><td className="p-4 font-semibold text-slate-800">{formatHour(hour.hour)}</td><td className="p-4 text-slate-600">{hour.requestsPerSecond.toLocaleString("en-IN")} req/s</td><td className="p-4 text-slate-600">{hour.requiredInstances}</td><td className="p-4 font-semibold text-slate-800">{hour.dynamicAvailableInstances}</td><td className="p-4 text-slate-600">{hour.dynamicServingCapacity.toLocaleString("en-IN")} req/s</td><td className="p-4 text-slate-600">{hour.fixedAvailableInstances}</td><td className="p-4 text-slate-600">{hour.fixedServingCapacity.toLocaleString("en-IN")} req/s</td><td className="p-4">{hour.dynamicSlaBreached ? <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700"><AlertTriangle size={13} /> Breach</span> : <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700"><CheckCircle2 size={13} /> Met</span>}</td></tr>)}</tbody></table></section>
  </div>;
}

export function ElasticitySimulator({ workloads }: { workloads: SavedWorkload[] }) {
  const [selectedWorkloadId, setSelectedWorkloadId] = useState(workloads[0]?.id ?? "");
  const [simulation, setSimulation] = useState<ElasticitySimulation | null>(null);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const selectedWorkload = workloads.find((workload) => workload.id === selectedWorkloadId);

  function runSimulation() {
    if (!selectedWorkload) {
      setSimulation(null);
      setSimulationError("Select a saved workload before running the simulation.");
      return;
    }

    try {
      setSimulation(runElasticitySimulation(selectedWorkload));
      setSimulationError(null);
    } catch (error) {
      setSimulation(null);
      setSimulationError(error instanceof Error ? error.message : "Unable to run the simulation.");
    }
  }

  return <div className="mx-auto max-w-7xl">
    <section className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold text-indigo-600">24-HOUR INFRASTRUCTURE RESPONSE</p>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">Elasticity simulator</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Compare delayed dynamic scaling with fixed peak provisioning using a saved workload&apos;s real traffic profile.</p>
      </div>
      <BarChart3 className="text-indigo-600" size={30} />
    </section>
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <label className="flex-1 text-sm font-semibold text-slate-700">Saved workload
          <select
            value={selectedWorkloadId}
            onChange={(event) => {
              setSelectedWorkloadId(event.target.value);
              setSimulation(null);
              setSimulationError(null);
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          >
            {workloads.map((workload) => <option key={workload.id} value={workload.id}>{workload.name} · {new Date(workload.createdAt).toLocaleDateString("en-IN")}</option>)}
          </select>
        </label>
        <button type="button" onClick={runSimulation} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700">
          <Play size={17} /> Run simulation
        </button>
        {simulation && <button type="button" onClick={runSimulation} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
          <RefreshCw size={17} /> Rerun
        </button>}
      </div>
      {!selectedWorkload && <p className="mt-4 text-sm text-amber-700" role="alert">
        No saved workload is selected. <Link href="/workload" className="font-semibold underline">Create a workload analysis</Link> to continue.
      </p>}
      {simulationError && <p className="mt-4 text-sm text-rose-700" role="alert">{simulationError}</p>}
      {simulation && selectedWorkload && <p className="mt-4 text-sm text-emerald-700" role="status">Simulation complete for {selectedWorkload.name}.</p>}
    </section>
    {simulation && <SimulatorResults simulation={simulation} />}
  </div>;
}
