import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import DashboardShell from "@/components/workspace/DashboardShell";
import ExportsWorkspace from "@/components/workspace/ExportsWorkspace";
import {
  getUserEntitlementSummary,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { listUserExportLogs } from "@/services/exports/export-orchestrator.service";
import { listPipelineItems } from "@/services/workspace/pipeline.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "PDF Exports & History",
  description:
    "Download structured Application Pipeline Reports, Single-Grant Readiness Packets, and Side-by-Side Comparison PDFs.",
});

async function ExportsLiveBody() {
  await connection();
  const initial = await getCurrentUser();
  if (!initial) {
    redirect("/login?next=/dashboard/exports");
  }

  await refreshUsageWindowIfExpired(initial.user.id);
  const refreshed = (await getCurrentUser()) ?? initial;
  const { entitlements } = getUserEntitlementSummary(refreshed.user);

  const [logs, pipelineItems] = await Promise.all([
    listUserExportLogs(refreshed.user.id, 25),
    listPipelineItems(refreshed.user.id, entitlements.appealNavigatorEnabled),
  ]);

  return (
    <ExportsWorkspace
      initialLogs={logs}
      initialQuotas={{
        pdfBriefsUsed: refreshed.user.usage.pdfBriefsUsedThisWindow,
        pdfBriefsMax: entitlements.pdfBriefsPerMonth,
        pdfReportsUsed: refreshed.user.usage.pdfReportsUsedThisWindow,
        pdfReportsMax: entitlements.pdfReportsPerMonth,
        pdfComparesUsed: refreshed.user.usage.pdfComparesUsedThisWindow,
        pdfComparesMax: entitlements.pdfComparesPerMonth,
        compareMaxItems: entitlements.compareMaxItems,
        windowEndsAt: refreshed.user.usage.windowEndsAt,
      }}
      pipelineItems={pipelineItems}
    />
  );
}

export default function DashboardExportsPage() {
  return (
    <DashboardShell
      activeTab="exports"
      badge="Verified PDF Export Suite"
      title="Printable PDF Reports & Audit History"
      subtitle="Generate clean, formatted readiness checklists, full pipeline reports, and side-by-side decision matrices."
    >
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />}
      >
        <ExportsLiveBody />
      </Suspense>
    </DashboardShell>
  );
}
