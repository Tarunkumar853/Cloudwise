"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Cloud, Plus, Server, Sparkles, Wallet, Zap } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { DashboardShell } from "@/components/dashboard-shell";

const spending = [
  { month: "Jan", cost: 18000, optimized: 14500 }, { month: "Feb", cost: 22000, optimized: 17000 },
  { month: "Mar", cost: 19500, optimized: 15500 }, { month: "Apr", cost: 27000, optimized: 19000 },
  { month: "May", cost: 23500, optimized: 18000 }, { month: "Jun", cost: 31000, optimized: 22000 },
  { month: "Jul", cost: 24800, optimized: 16400 },
];

const allocation = [
  { name: "IaaS", value: 48, color: "#635BFF" }, { name: "PaaS", value: 32, color: "#18A999" }, { name: "SaaS", value: 20, color: "#F5A623" },
];

const activities = [
  { title: "Workload analysis completed", time: "Today, 10:42 AM" },
  { title: "Cost comparison generated", time: "Today, 09:15 AM" },
  { title: "Elasticity simulation created", time: "Yesterday" },
];

export default function HomePage() {
  return (
    <DashboardShell>
      <div className="space-y-8">
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-indigo-600"><Sparkles size={15} /> CLOUD INTELLIGENCE PLATFORM</div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">Good morning, welcome back.</h2>
            <p className="mt-2 text-sm text-slate-500">Here&apos;s what&apos;s happening with your cloud infrastructure.</p>
          </div>
          <Link href="/workload" className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"><Plus size={17} /> New analysis</Link>
        </section>

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { title: "Estimated Monthly Cost", value: "₹24,800", note: "12.5% vs previous period", icon: Wallet, color: "bg-indigo-50 text-indigo-600", trend: "down" },
            { title: "Potential Savings", value: "₹8,400", note: "Based on sample analysis", icon: Zap, color: "bg-emerald-50 text-emerald-600", trend: "up" },
            { title: "Recommended Model", value: "PaaS", note: "Sample recommendation", icon: Cloud, color: "bg-violet-50 text-violet-600", trend: "up" },
            { title: "Peak Instances", value: "4", note: "Illustrative peak demand", icon: Server, color: "bg-amber-50 text-amber-600", trend: "up" },
          ].map((item) => {
            const Icon = item.icon;
            const Trend = item.trend === "up" ? ArrowUpRight : ArrowDownRight;
            return <article key={item.title} className="rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:shadow-lg hover:shadow-slate-200/40"><div className="flex items-start justify-between"><p className="text-xs font-semibold text-slate-500">{item.title}</p><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}><Icon size={20} /></div></div><p className="mt-5 text-2xl font-extrabold text-slate-900">{item.value}</p><p className="mt-3 flex items-center gap-1 text-[11px] text-slate-400"><Trend size={14} className="text-emerald-500" />{item.note}</p></article>;
          })}
        </section>

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <article className="rounded-2xl border border-slate-200/80 bg-white p-5 md:p-7 xl:col-span-2">
            <div className="flex items-center justify-between gap-3"><div><h3 className="font-bold text-slate-900">Cost analytics</h3><p className="mt-1 text-xs text-slate-400">Estimated spending versus optimized cost</p></div><span className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500">Last 7 months</span></div>
            <div className="mb-2 mt-6 flex gap-5"><span className="flex items-center gap-2 text-xs text-slate-500"><i className="h-2 w-2 rounded-full bg-indigo-500" />Actual estimate</span><span className="flex items-center gap-2 text-xs text-slate-500"><i className="h-2 w-2 rounded-full bg-emerald-400" />Optimized estimate</span></div>
            <div className="h-[270px] w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={spending}><defs><linearGradient id="costFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#635BFF" stopOpacity={0.2} /><stop offset="95%" stopColor="#635BFF" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#F0F1F5" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#94A3B8", fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#94A3B8", fontSize: 10 }} tickFormatter={(value) => `₹${Number(value) / 1000}k`} /><Tooltip formatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`} /><Area type="monotone" dataKey="cost" stroke="#635BFF" strokeWidth={2.5} fill="url(#costFill)" /><Area type="monotone" dataKey="optimized" stroke="#18A999" strokeWidth={2} fill="transparent" /></AreaChart></ResponsiveContainer></div>
          </article>
          <article className="rounded-2xl border border-slate-200/80 bg-white p-5 md:p-7"><h3 className="font-bold text-slate-900">Service distribution</h3><p className="mt-1 text-xs text-slate-400">Illustrative workload allocation</p><div className="relative h-[220px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={allocation} dataKey="value" innerRadius={65} outerRadius={88} paddingAngle={5} stroke="none">{allocation.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip formatter={(value) => `${value}%`} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-extrabold text-slate-900">100%</span><span className="text-[10px] text-slate-400">Distribution</span></div></div><div className="space-y-4">{allocation.map((item) => <div key={item.name} className="flex justify-between text-xs"><span className="flex items-center gap-2 text-slate-500"><i className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />{item.name}</span><span className="font-bold text-slate-800">{item.value}%</span></div>)}</div></article>
        </section>

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-3"><article className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white md:p-8 xl:col-span-2"><div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs"><Sparkles size={14} /> SMART INSIGHTS</div><h3 className="mt-5 text-2xl font-bold">Optimize your cloud strategy</h3><p className="mt-3 max-w-lg text-sm leading-6 text-indigo-100">Analyze requirements and compare cloud service models to find a cost-effective deployment strategy.</p><Link href="/workload" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-50">Start workload analysis</Link></article><article className="rounded-2xl border border-slate-200/80 bg-white p-6"><h3 className="font-bold text-slate-900">Quick actions</h3>{[{ name: "Analyze workload", href: "/workload" }, { name: "Compare cloud costs", href: "/comparison" }, { name: "Run simulation", href: "/simulator" }].map((item) => <Link key={item.href} href={item.href} className="flex items-center justify-between border-b border-slate-100 py-4 text-sm text-slate-600 last:border-0 hover:text-indigo-600"><span>{item.name}</span><ArrowUpRight size={16} /></Link>)}</article></section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 md:p-7"><h3 className="mb-6 font-bold text-slate-900">Recent activity</h3><div className="space-y-5">{activities.map((activity) => <div key={activity.title} className="flex items-center gap-3"><div className="h-10 w-10 rounded-xl bg-emerald-50" /><div><p className="text-sm font-semibold text-slate-700">{activity.title}</p><p className="mt-1 text-xs text-slate-400">{activity.time}</p></div></div>)}</div></section>
        <footer className="pb-4 text-center text-xs text-slate-400">© 2026 CloudWise · Intelligent cloud decisions</footer>
      </div>
    </DashboardShell>
  );
}
