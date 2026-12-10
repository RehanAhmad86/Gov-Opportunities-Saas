import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AdminRequestsWorkspace from "@/components/admin/AdminRequestsWorkspace";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ShieldCheckIcon } from "@/components/ui/Icons";
import { getCurrentUser, isAuthorizedAdminUser } from "@/lib/auth/session";
import { listAdminMissingGrantRequests } from "@/services/concierge/missing-grant-request.service";
import { listAdminPublicFeedback } from "@/services/concierge/public-feedback.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Admin Concierge & Feedback Queue",
  description:
    "Staff queue for triaging missing-grant sourcing requests, promoting curated programs to catalog, and reviewing link reports.",
});

async function AdminLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/admin/requests");
  }

  if (!isAuthorizedAdminUser(session.user)) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-950">
        <p className="font-semibold">Administrator Access Required</p>
        <p className="mt-1 text-xs">
          Access is strictly restricted to authorized @grabgrant.com admin accounts. Return to your{" "}
          <Link href="/dashboard" className="font-semibold underline">
            Member Workspace
          </Link>
          .
        </p>
      </div>
    );
  }

  const [requests, feedback] = await Promise.all([
    listAdminMissingGrantRequests({ status: "all" }),
    listAdminPublicFeedback(60),
  ]);

  return (
    <AdminRequestsWorkspace
      initialRequests={requests}
      initialFeedback={feedback}
    />
  );
}

export default function AdminRequestsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <section className="bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
                <ShieldCheckIcon size={13} />
                <span>Staff Operations Console</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-semibold tracking-tight sm:text-3xl">
                Concierge Research &amp; Public Feedback Queue
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin"
                className="rounded-full border border-[#563d2b] bg-[#241811] px-3.5 py-1.5 text-xs font-semibold text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              >
                Data Sync Console
              </Link>
              <span className="rounded-full bg-[#b3743c] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff]">
                Concierge Queue
              </span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={<div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />}
        >
          <AdminLiveBody />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
