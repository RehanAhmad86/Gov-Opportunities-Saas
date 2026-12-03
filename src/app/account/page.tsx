import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AccountOverviewPanel from "@/components/auth/AccountOverviewPanel";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Account & Security — FindGovAid",
  description:
    "Manage your FindGovAid profile, verification status, plan tier, and active security sessions.",
};

async function AccountLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/account");
  }
  return <AccountOverviewPanel user={session.user} />;
}

export default function AccountPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#decbb7] hover:text-[#fbf7f2]"
          >
            <ChevronLeftIcon size={14} />
            <span>Back to FindGovAid Home</span>
          </Link>
          <div className="mt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>Authenticated Account</span>
            </div>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#fbf7f2]">
              Account &amp; Security Overview
            </h1>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="h-72 animate-pulse rounded-2xl bg-[#ffffff]" />
          }
        >
          <AccountLiveBody />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
