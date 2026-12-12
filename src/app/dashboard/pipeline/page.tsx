import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import DashboardShell from "@/components/workspace/DashboardShell";
import PipelineWorkspace from "@/components/workspace/PipelineWorkspace";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { listPipelineItems } from "@/services/workspace/pipeline.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "My Application Pipeline & Appeals",
  description:
    "Track saved grants and public programs across preparation stages, interactive document checklists, and appeal timelines.",
});

async function PipelineLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/dashboard/pipeline");
  }

  const { entitlements } = getUserEntitlementSummary(session.user);
  const items = await listPipelineItems(
    session.user.id,
    entitlements.appealNavigatorEnabled
  );

  return (
    <PipelineWorkspace
      initialItems={items}
      limit={entitlements.savedPipelineMax}
      appealNavigatorEnabled={entitlements.appealNavigatorEnabled}
      compareMaxItems={entitlements.compareMaxItems}
    />
  );
}

export default function DashboardPipelinePage() {
  return (
    <DashboardShell
      activeTab="pipeline"
      badge="Stage & Checklist Tracker"
      title="Application Pipeline & Appeal Navigator"
      subtitle="Organize programs from shortlist through submission and award—with automatic appeal guidance if any application is archived or denied."
    >
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />}
      >
        <PipelineLiveBody />
      </Suspense>
    </DashboardShell>
  );
}
