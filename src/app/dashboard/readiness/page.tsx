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
  title: "Document Readiness Quiz & Checklist",
  description:
    "Take a 10-question grant document readiness quiz, manage custom required documents, export PDF readiness reports, and contact support.",
});

async function ReadinessLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/dashboard/readiness");
  }

  const { entitlements } = getUserEntitlementSummary(session.user);
  const baseUser = {
    fullName: session.user.fullName || "",
    email: session.user.email || "",
  };

  if (entitlements.readinessTrackerLevel === "none") {
    return (
      <ReadinessWorkspace
        initialItems={[]}
        accessLevel="none"
        initialUser={baseUser}
      />
    );
  }

  const data = await listAndSeedReadinessItems(session.user);
  return (
    <ReadinessWorkspace
      initialItems={data.items}
      accessLevel={data.level}
      initialUser={baseUser}
    />
  );
}

export default function DashboardReadinessPage() {
  return (
    <DashboardShell
      activeTab="readiness"
      badge="Document Readiness"
      title="Document Readiness Quiz & Custom Checklist"
      subtitle="Check which grant documents you already have, spot what is missing, track custom fields, and export a printable checklist PDF."
    >
      <Suspense
        fallback={<div className="h-80 animate-pulse rounded-2xl bg-[#ffffff]" />}
      >
        <ReadinessLiveBody />
      </Suspense>
    </DashboardShell>
  );
}
