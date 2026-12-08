import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import DashboardShell from "@/components/workspace/DashboardShell";
import SavedCalculatorsWorkspace from "@/components/workspace/SavedCalculatorsWorkspace";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { listSavedCalculations } from "@/services/workspace/calculators-history.service";
import { listPipelineItems } from "@/services/workspace/pipeline.service";
import { listRenewalTrackers } from "@/services/workspace/renewals.service";
import { evaluateUserStackingReport } from "@/services/workspace/stacking-advisor.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Saved Calculator History, Stacking & Renewals",
  description:
    "Review saved 2026–2027 eligibility checks, benefit stacking and cliff warnings, and 6/12-month recertification reminders.",
});

async function SavedCalcsLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/dashboard/calculators");
  }

  const { entitlements } = getUserEntitlementSummary(session.user);
  const [calculations, pipelineItems, renewals] = await Promise.all([
    listSavedCalculations(session.user.id),
    listPipelineItems(session.user.id, entitlements.appealNavigatorEnabled),
    listRenewalTrackers(session.user.id),
  ]);

  const stackingReport = evaluateUserStackingReport(
    session.user,
    calculations,
    pipelineItems
  );

  return (
    <SavedCalculatorsWorkspace
      initialCalculations={calculations}
      initialStackingReport={stackingReport}
      initialRenewals={renewals}
      calcLimit={entitlements.savedCalculationsMax}
      renewalLimit={entitlements.renewalTrackersMax}
    />
  );
}

export default function DashboardCalculatorsPage() {
  return (
    <DashboardShell
      activeTab="calculators"
      badge="Eligibility History & Stacking"
      title="Saved Checks, Benefit Stacking & Renewals"
      subtitle="See how your calculator thresholds interact across programs, avoid sudden income cliffs, and track 6/12-month recertifications."
    >
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />}
      >
        <SavedCalcsLiveBody />
      </Suspense>
    </DashboardShell>
  );
}
