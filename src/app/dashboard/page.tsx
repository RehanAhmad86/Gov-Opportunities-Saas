import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import DashboardShell from "@/components/workspace/DashboardShell";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { listSavedCalculations } from "@/services/workspace/calculators-history.service";
import { listPipelineItems } from "@/services/workspace/pipeline.service";
import { listRenewalTrackers } from "@/services/workspace/renewals.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Member Workspace Overview",
  description:
    "Your personalized GrabGrant hub: saved grants pipeline, eligibility history, stacking advisories, document readiness, and alert preferences.",
});

async function DashboardOverviewBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/dashboard");
  }

  const { user } = session;
  const { entitlements } = getUserEntitlementSummary(user);

  const [pipeline, calculations, renewals] = await Promise.all([
    listPipelineItems(user.id, entitlements.appealNavigatorEnabled),
    listSavedCalculations(user.id),
    listRenewalTrackers(user.id),
  ]);

  const upcomingDeadlines = pipeline
    .filter(
      (p) =>
        p.customDeadlineAt &&
        !["awarded", "archived"].includes(p.stage) &&
        new Date(p.customDeadlineAt) >= new Date()
    )
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/dashboard/pipeline"
          className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]"
        >
          <p className="text-xs font-medium text-[#594436]">Pipeline Grants</p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {pipeline.length}{" "}
            <span className="text-sm font-normal text-[#594436]">
              / {entitlements.savedPipelineMax === -1 ? "∞" : entitlements.savedPipelineMax}
            </span>
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#8a572a]">
            <span>Manage Stages</span>
            <ArrowRightIcon size={12} />
          </p>
        </Link>

        <Link
          href="/dashboard/calculators"
          className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]"
        >
          <p className="text-xs font-medium text-[#594436]">Saved Eligibility Checks</p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {calculations.length}{" "}
            <span className="text-sm font-normal text-[#594436]">
              / {entitlements.savedCalculationsMax === -1 ? "∞" : entitlements.savedCalculationsMax}
            </span>
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#8a572a]">
            <span>View Stacking Guide</span>
            <ArrowRightIcon size={12} />
          </p>
        </Link>

        <Link
          href="/dashboard/readiness"
          className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]"
        >
          <p className="text-xs font-medium text-[#594436]">Document Readiness</p>
          <p className="mt-1 text-lg font-bold capitalize text-[#1f140e]">
            {entitlements.readinessTrackerLevel === "none"
              ? "Basic+ Workspace"
              : entitlements.readinessTrackerLevel.replace(/_/g, " ")}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#8a572a]">
            <span>Open Checklists</span>
            <ArrowRightIcon size={12} />
          </p>
        </Link>

        <Link
          href="/dashboard/calculators"
          className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]"
        >
          <p className="text-xs font-medium text-[#594436]">Active Renewals</p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {renewals.length}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#8a572a]">
            <span>Churn Guard</span>
            <ArrowRightIcon size={12} />
          </p>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-base font-semibold text-[#1f140e]">
            Upcoming Saved Deadlines
          </h2>
          {upcomingDeadlines.length === 0 ? (
            <p className="mt-3 text-xs text-[#594436]">
              No upcoming deadlines saved yet. Save grants from{" "}
              <Link href="/grants/finder" className="font-semibold text-[#8a572a] underline">
                Aid &amp; Grant Matcher
              </Link>{" "}
              to track them here.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5 text-xs">
              {upcomingDeadlines.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-xl bg-[#faf6f0] px-3.5 py-2.5"
                >
                  <span className="truncate font-semibold text-[#1f140e]">
                    {p.title}
                  </span>
                  <span className="shrink-0 font-mono text-[#8a572a]">
                    {p.customDeadlineAt
                      ? new Date(p.customDeadlineAt).toLocaleDateString("en-US")
                      : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-base font-semibold text-[#1f140e]">
            Quick Next Actions
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              href="/grants/finder"
              className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-4 py-3 text-xs font-semibold text-[#1f140e] hover:border-[#b3743c]"
            >
              Match New Aid &amp; Grants →
            </Link>
            <Link
              href="/grants/calculators"
              className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-4 py-3 text-xs font-semibold text-[#1f140e] hover:border-[#b3743c]"
            >
              Run 2026 Eligibility Tools →
            </Link>
            <Link
              href="/dashboard/preferences"
              className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-4 py-3 text-xs font-semibold text-[#1f140e] hover:border-[#b3743c]"
            >
              Configure Email Alerts →
            </Link>
            <Link
              href="/dashboard/exports"
              className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-4 py-3 text-xs font-semibold text-[#1f140e] hover:border-[#b3743c]"
            >
              Export PDF Packets &amp; Reports →
            </Link>
            <Link
              href="/dashboard/requests"
              className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-4 py-3 text-xs font-semibold text-[#1f140e] hover:border-[#b3743c]"
            >
              Request Missing Grant Sourcing →
            </Link>
            <Link
              href="/dashboard/billing"
              className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-4 py-3 text-xs font-semibold text-[#1f140e] hover:border-[#b3743c]"
            >
              View Plan &amp; Quotas →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DashboardShell
      activeTab="overview"
      badge="Member Workspace Hub"
      title="Your Benefits & Grants Workspace"
      subtitle="Track saved applications, monitor benefit stacking rules, keep proof documents fresh, and manage email alerts."
    >
      <Suspense
        fallback={<div className="h-72 animate-pulse rounded-2xl bg-[#ffffff]" />}
      >
        <DashboardOverviewBody />
      </Suspense>
    </DashboardShell>
  );
}
