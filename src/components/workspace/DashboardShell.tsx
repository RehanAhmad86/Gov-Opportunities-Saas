import Link from "next/link";
import type { ReactNode } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";

export type DashboardTabKey =
  | "overview"
  | "pipeline"
  | "calculators"
  | "readiness"
  | "exports"
  | "requests"
  | "preferences"
  | "billing";

interface DashboardShellProps {
  activeTab: DashboardTabKey;
  badge: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

const TABS: Array<{ id: DashboardTabKey; label: string; href: string }> = [
  { id: "overview", label: "Overview", href: "/dashboard" },
  { id: "pipeline", label: "My Pipeline", href: "/dashboard/pipeline" },
  {
    id: "calculators",
    label: "Saved Checks & Stacking",
    href: "/dashboard/calculators",
  },
  { id: "readiness", label: "Doc Readiness & UEI", href: "/dashboard/readiness" },
  { id: "exports", label: "PDF Exports", href: "/dashboard/exports" },
  { id: "requests", label: "Custom Requests", href: "/dashboard/requests" },
  {
    id: "preferences",
    label: "Preferences & Alerts",
    href: "/dashboard/preferences",
  },
  { id: "billing", label: "Plan & Quotas", href: "/dashboard/billing" },
];

export default function DashboardShell({
  activeTab,
  badge,
  title,
  subtitle,
  children,
}: DashboardShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 font-medium hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>Account Overview</span>
            </Link>
            <Link href="/finder" className="font-medium text-[#e7ba8c] hover:underline">
              Aid &amp; Grant Matcher →
            </Link>
          </div>

          <div className="mt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>{badge}</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#decbb7]">{subtitle}</p>
          </div>

          <nav
            aria-label="Dashboard sections"
            className="no-scrollbar mt-5 flex gap-2 overflow-x-auto border-t border-[#442e20] pt-4"
          >
            {TABS.map((t) => {
              const active = t.id === activeTab;
              return (
                <Link
                  key={t.id}
                  href={t.href}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#b3743c] text-[#ffffff]"
                      : "border border-[#563d2b] bg-[#241811] text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
