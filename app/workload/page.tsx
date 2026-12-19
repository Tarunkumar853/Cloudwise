"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, ChevronRight, LoaderCircle, Save, Sparkles } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { saveWorkload } from "@/lib/supabase";
import {
  buildTrafficProfile,
  createDefaultWorkload,
  formatHour,
  trafficTemplates,
  type TrafficTemplate,
  type WorkloadInput,
  type YesNo,
} from "@/lib/workload";

const inputClassName = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

function YesNoField({ label, description, value, onChange }: { label: string; description: string; value: YesNo; onChange: (value: YesNo) => void }) {
  return (
    <fieldset className="rounded-xl border border-slate-200 p-4">
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><p className="text-sm font-semibold text-slate-800">{label}</p><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>
        <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1" role="group" aria-label={label}>
          {(["yes", "no"] as const).map((option) => <button key={option} type="button" onClick={() => onChange(option)} className={`rounded-md px-4 py-2 text-xs font-bold capitalize transition ${value === option ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`} aria-pressed={value === option}>{option}</button>)}
        </div>
      </div>
    </fieldset>
  );
}

export default function WorkloadPage() {
  const router = useRouter();
  const [workload, setWorkload] = useState<WorkloadInput>(createDefaultWorkload);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateField<Key extends keyof WorkloadInput>(field: Key, value: WorkloadInput[Key]) {
    setWorkload((current) => ({ ...current, [field]: value }));
  }

  function applyTrafficTemplate(template: Exclude<TrafficTemplate, "custom">) {
    const values = trafficTemplates[template];
    updateField("trafficTemplate", template);
    setWorkload((current) => ({
      ...current,
      trafficTemplate: template,
      trafficProfile: buildTrafficProfile(values),
      averageRequestsPerHour: Math.round(values.reduce((total, value) => total + value, 0) / values.length),
      peakRequestsPerHour: Math.max(...values),
    }));
  }

  function updateTrafficHour(hour: number, requests: number) {
    setWorkload((current) => ({
      ...current,
      trafficTemplate: "custom",
      trafficProfile: current.trafficProfile.map((item) => item.hour === hour ? { ...item, requests } : item),
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const hasValidTraffic = workload.trafficProfile.every((hour) => Number.isFinite(hour.requests) && hour.requests >= 0);
    if (!hasValidTraffic) {
      setError("Each hour in the traffic profile needs a whole number that is zero or greater.");
      return;
    }
    if (workload.peakRequestsPerHour < workload.averageRequestsPerHour) {
      setError("Peak requests per hour must be greater than or equal to average requests per hour.");
      return;
    }

    setIsSaving(true);
    try {
      const savedWorkload = await saveWorkload(workload);
      router.push(`/recommendations?workloadId=${encodeURIComponent(savedWorkload.id)}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "We could not save the workload. Please try again.");
      setIsSaving(false);
    }
  }

  return (
    <DashboardShell>
      <form onSubmit={handleSubmit} className="mx-auto max-w-5xl space-y-6">
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-indigo-600"><Sparkles size={15} /> WORKLOAD ANALYSIS</div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">Tell us about your workload</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Provide your traffic and reliability requirements. CloudWise will save this analysis and create a transparent recommendation.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700"><BarChart3 size={18} /> 24-hour profile included</div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 md:p-7">
          <h3 className="text-lg font-bold text-slate-900">Application details</h3>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Workload name<input required minLength={2} maxLength={100} value={workload.name} onChange={(event) => updateField("name", event.target.value)} className={inputClassName} placeholder="Campus learning portal" /></label>
            <label className="text-sm font-medium text-slate-700">Application type<select value={workload.applicationType} onChange={(event) => updateField("applicationType", event.target.value as WorkloadInput["applicationType"])} className={inputClassName}><option value="web">Web application</option><option value="mobile">Mobile backend</option><option value="api">API service</option><option value="data">Data processing</option></select></label>
            <label className="text-sm font-medium text-slate-700 md:col-span-2">Short description<textarea value={workload.description} onChange={(event) => updateField("description", event.target.value)} className={`${inputClassName} min-h-24 resize-y`} placeholder="What does this application do and who uses it?" /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 md:p-7">
          <h3 className="text-lg font-bold text-slate-900">Capacity and budget</h3>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <label className="text-sm font-medium text-slate-700">Monthly budget (₹)<input required min="0" type="number" value={workload.monthlyBudget} onChange={(event) => updateField("monthlyBudget", Number(event.target.value))} className={inputClassName} /></label>
            <label className="text-sm font-medium text-slate-700">Average requests/second<input required min="0" type="number" value={workload.averageRequestsPerHour} onChange={(event) => updateField("averageRequestsPerHour", Number(event.target.value))} className={inputClassName} /></label>
            <label className="text-sm font-medium text-slate-700">Peak requests/second<input required min="0" type="number" value={workload.peakRequestsPerHour} onChange={(event) => updateField("peakRequestsPerHour", Number(event.target.value))} className={inputClassName} /></label>
            <label className="text-sm font-medium text-slate-700">Monthly active users<input required min="0" type="number" value={workload.monthlyActiveUsers} onChange={(event) => updateField("monthlyActiveUsers", Number(event.target.value))} className={inputClassName} /></label>
            <label className="text-sm font-medium text-slate-700">Storage (GB/month)<input required min="0" type="number" value={workload.storageGb} onChange={(event) => updateField("storageGb", Number(event.target.value))} className={inputClassName} /></label>
            <label className="text-sm font-medium text-slate-700">Data transfer out (GB/month)<input required min="0" type="number" value={workload.dataTransferOutGb} onChange={(event) => updateField("dataTransferOutGb", Number(event.target.value))} className={inputClassName} /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 md:p-7">
          <h3 className="text-lg font-bold text-slate-900">Reliability requirements</h3>
          <div className="mt-6 space-y-3">
            <YesNoField label="Automatic scaling" description="Should capacity grow or shrink when traffic changes?" value={workload.needsAutoScaling} onChange={(value) => updateField("needsAutoScaling", value)} />
            <YesNoField label="High availability" description="Should the service continue if one component or zone becomes unavailable?" value={workload.needsHighAvailability} onChange={(value) => updateField("needsHighAvailability", value)} />
            <YesNoField label="Managed services" description="Would you prefer the cloud provider to operate databases and platform components?" value={workload.needsManagedServices} onChange={(value) => updateField("needsManagedServices", value)} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">24-hour traffic profile</h3><p className="mt-1 text-sm text-slate-500">Choose a starting template, then edit any hour. Values represent requests per second during that hour.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">Peak in profile: {Math.max(...workload.trafficProfile.map((item) => item.requests)).toLocaleString("en-IN")} req/s</span></div>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(["steady", "business", "evening"] as const).map((template) => <button key={template} type="button" onClick={() => applyTrafficTemplate(template)} className={`rounded-xl border p-4 text-left transition ${workload.trafficTemplate === template ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:border-indigo-200"}`}><span className="block text-sm font-bold capitalize text-slate-800">{template === "business" ? "Business hours" : template === "evening" ? "Evening peak" : "Steady traffic"}</span><span className="mt-1 block text-xs text-slate-500">{template === "business" ? "Higher demand from 9 AM to 5 PM" : template === "evening" ? "Higher demand after 5 PM" : "The same demand across the day"}</span></button>)}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {workload.trafficProfile.map((item) => <label key={item.hour} className="rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-600">{formatHour(item.hour)}<input aria-label={`${formatHour(item.hour)} requests per second`} min="0" step="1" type="number" value={item.requests} onChange={(event) => updateTrafficHour(item.hour, Number(event.target.value))} className="mt-2 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500" /></label>)}
          </div>
        </section>

        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-4 pb-4"><p className="max-w-xl text-xs leading-5 text-slate-500">Submitting saves your inputs to the configured Supabase project. Your recommendation is calculated from the values above, so you can explain every result in your viva.</p><button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400">{isSaving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}{isSaving ? "Saving workload..." : "Analyze workload"}<ChevronRight size={17} /></button></div>
      </form>
    </DashboardShell>
  );
}
