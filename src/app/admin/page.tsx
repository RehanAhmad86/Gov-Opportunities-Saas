import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AdminSyncConsole from "@/components/admin/AdminSyncConsole";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ShieldCheckIcon } from "@/components/ui/Icons";
import { getCurrentUser, isAuthorizedAdminUser } from "@/lib/auth/session";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";
import { getAdminSyncOverview } from "@/services/admin/admin-sync.service";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Admin Data Sync & Operations Console",
  description:
    "Restricted staff console for refreshing the 17 grant categories, SAM.gov Federal RFPs, scheduled alert digests, and Atlas M0 storage.",
});

async function AdminLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/admin");
  }

  if (!isAuthorizedAdminUser(session.user)) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-950">
        <p className="font-semibold">Administrator Access Denied</p>
        <p className="mt-1 text-xs leading-relaxed">
          Access to this operations console is strictly restricted to verified{" "}
          <code>@grabgrant.com</code> staff accounts with admin privileges.
          Return to your{" "}
          <Link href="/dashboard" className="font-semibold underline">
            Member Workspace
          </Link>
          .
        </p>
      </div>
    );
  }

  const overview = await getAdminSyncOverview();

  return (
    <AdminSyncConsole
      initialOverview={overview}
      adminEmail={session.user.email || ""}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <Suspense
        fallback={
          <div className="h-[60px] w-full border-b border-[#4c3525] bg-[#231710]" />
        }
      >
        <SiteHeader />
      </Suspense>

      <section className="bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
                <ShieldCheckIcon size={13} />
                <span>Restricted @grabgrant.com Staff Operations</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-semibold tracking-tight sm:text-3xl">
                Data Sync &amp; Platform Operations Console
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#b3743c] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff]">
                Data Sync
              </span>
              <Link
                href="/admin/requests"
                className="rounded-full border border-[#563d2b] bg-[#241811] px-3.5 py-1.5 text-xs font-semibold text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              >
                Concierge &amp; Feedback Queue
              </Link>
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
