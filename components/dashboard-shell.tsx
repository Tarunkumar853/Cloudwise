"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { getSupabaseAuthClient } from "@/lib/supabase-auth";
import {
  Activity,
  Bell,
  Calculator,
  Cloud,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";

type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const navigationItems: NavigationItem[] = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Workload", href: "/workload", icon: Cloud },
  { label: "Recommendations", href: "/recommendations", icon: Sparkles },
  { label: "Cost Comparison", href: "/comparison", icon: Calculator },
  { label: "Elasticity Simulator", href: "/simulator", icon: Activity },
  { label: "Saved Scenarios", href: "/scenarios", icon: FolderOpen },
];

function currentPage(pathname: string): string {
  if (pathname === "/evaluator") return "Evaluator dashboard";
  if (pathname === "/settings") return "Settings";
  return navigationItems.find((item) => item.href === pathname)?.label ?? "CloudWise";
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-white">
      <Link href="/" className="flex h-20 items-center gap-3 border-b border-slate-100 px-6" onClick={onNavigate}>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
          <Cloud size={23} />
        </span>
        <span>
          <span className="block text-xl font-extrabold tracking-tight text-slate-900">
            CloudWise<span className="text-indigo-600">.</span>
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">Cloud intelligence</span>
        </span>
      </Link>

      <nav className="px-4 pt-8" aria-label="Workspace navigation">
        <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-slate-400">Workspace</p>
        <div className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={19} />
                {item.label}
                {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-600" />}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="mt-auto p-4">
        <div className="overflow-hidden rounded-2xl bg-slate-950 p-4 text-white">
          <Sparkles size={20} className="text-indigo-300" />
          <p className="mt-3 text-sm font-semibold">Optimize smarter</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">Discover opportunities to reduce your cloud spending.</p>
          <Link
            href="/recommendations"
            onClick={onNavigate}
            className="mt-4 block rounded-lg bg-white py-2 text-center text-xs font-bold text-slate-900"
          >
            Explore insights
          </Link>
        </div>
        <Link
          href="/settings"
          onClick={onNavigate}
          className={`mt-4 flex items-center gap-3 rounded-xl p-3 text-sm ${
            pathname === "/settings" ? "bg-indigo-50 text-indigo-700" : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          <Settings size={19} /> Settings
        </Link>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const pageTitle = currentPage(pathname);

  async function handleSignOut() {
    setAuthError(null);
    setIsSigningOut(true);

    try {
      const { error } = await getSupabaseAuthClient().auth.signOut();
      if (error) throw error;

      router.replace("/login");
      router.refresh();
    } catch (signOutError) {
      setAuthError(
        signOutError instanceof Error
          ? signOutError.message
          : "We could not sign you out. Please try again.",
      );
      setIsSigningOut(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-[#F7F8FC] text-slate-800">
      <aside className="hidden w-[255px] shrink-0 border-r border-slate-200/70 lg:block">
        <Sidebar />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            className="absolute inset-0 cursor-default bg-slate-950/40"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-[270px] shadow-2xl">
            <button
              type="button"
              className="absolute right-4 top-5 z-10 rounded p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
            >
              <X size={20} />
            </button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/70 bg-white/90 px-5 backdrop-blur md:px-9">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} />
            </button>
            <div>
              <p className="text-xs text-slate-400">Workspace / CloudWise</p>
              <h1 className="font-bold text-slate-900">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-400 sm:flex" aria-label="Search is not available yet">
              <Search size={15} /> Search
            </div>
            <Bell size={20} className="text-slate-500" aria-label="Notifications" />
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700" aria-label="Evaluator account">
              EV
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">{isSigningOut ? "Signing out..." : "Log out"}</span>
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] p-5 md:p-9">
          {authError && (
            <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
              {authError}
            </p>
          )}
          {children}
        </div>
      </section>
    </main>
  );
}
