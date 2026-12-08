import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import DashboardShell from "@/components/workspace/DashboardShell";
import ReadinessWorkspace from "@/components/workspace/ReadinessWorkspace";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { listAndSeedReadinessItems } from "@/services/workspace/readiness.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Document Readiness & Track B SAM.gov Validator",
  description:
    "Track 30-day household document freshness, annual SAM.gov UEI readiness, and Grants.gov attachment filename rules without storing raw PII.",
});

async function ReadinessLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/dashboard/readiness");
  }

  const { entitlements } = getUserEntitlementSummary(session.user);
  if (entitlements.readinessTrackerLevel === "none") {
    return <ReadinessWorkspace initialItems={[]} accessLevel="none" />;
  }

  const data = await listAndSeedReadinessItems(session.user);
  return (
    <ReadinessWorkspace initialItems={data.items} accessLevel={data.level} />
  );
}

export default function DashboardReadinessPage() {
  return (
    <DashboardShell
      activeTab="readiness"
      badge="Zero-PII Document Tracker"
      title="Document Freshness & Track B Compliance"
      subtitle="Keep paystubs, IDs, leases, and Track B SAM.gov UEI registrations current without uploading sensitive files."
    >
      <Suspense
        fallback={<div className="h-80 animate-pulse rounded-2xl bg-[#ffffff]" />}
      >
        <ReadinessLiveBody />
      </Suspense>
    </DashboardShell>
  );
}
