import { Cloud, ShieldCheck } from "lucide-react";

import { EvaluatorLoginForm } from "@/components/evaluator-login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8FC] px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Cloud size={24} />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            CloudWise<span className="text-indigo-600">.</span>
          </span>
        </div>

        <div className="mt-9">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            <ShieldCheck size={15} /> COLLEGE EVALUATOR ACCESS
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
            Sign in to your workspace
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Use the evaluator email and temporary password provided by the project owner.
          </p>
        </div>

        <EvaluatorLoginForm />
      </section>
    </main>
  );
}
