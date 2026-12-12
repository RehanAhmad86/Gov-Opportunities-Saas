import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import DashboardShell from "@/components/workspace/DashboardShell";
import RequestsWorkspace from "@/components/workspace/RequestsWorkspace";
import {
  getUserEntitlementSummary,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { listMemberMissingGrantRequests } from "@/services/concierge/missing-grant-request.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Custom Grant Requests",
  description:
    "Request personalized missing-grant and county-aid research from GrabGrant and import curated options directly into your application pipeline.",
});

async function RequestsLiveBody() {
  await connection();
  const initial = await getCurrentUser();
  if (!initial) {
    redirect("/login?next=/dashboard/requests");
  }

  await refreshUsageWindowIfExpired(initial.user.id);
  const refreshed = (await getCurrentUser()) ?? initial;
  const { entitlements } = getUserEntitlementSummary(refreshed.user);
  const requests = await listMemberMissingGrantRequests(refreshed.user.id);

  return (
    <RequestsWorkspace
      initialRequests={requests}
      initialQuotaUsed={refreshed.user.usage.conciergeRequestsUsedThisWindow}
      quotaLimit={entitlements.conciergeRequestsPerMonth}
      defaultState={refreshed.user.homeState || "NY"}
    />
  );
}

export default function DashboardRequestsPage() {
  return (
    <DashboardShell
      activeTab="requests"
      badge="Custom Aid Research Concierge"
      title="Missing-Grant & Custom Aid Requests"
      subtitle="Submit niche county, city, or specialized organization funding needs for curated official matches."
    >
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />}
      >
        <RequestsLiveBody />
      </Suspense>
    </DashboardShell>
  );
}
