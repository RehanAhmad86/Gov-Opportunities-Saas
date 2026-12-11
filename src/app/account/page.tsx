import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AccountOverviewPanel from "@/components/auth/AccountOverviewPanel";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { isEmailVerificationEnabled } from "@/config/auth/security-policy";
import { getCurrentUser } from "@/lib/auth/session";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Account & Profile",
  description:
    "Manage your GrabGrant profile, home state, verification status, plan tier, and active security sessions.",
});

async function AccountLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/account");
  }
  return (
    <AccountOverviewPanel
      user={session.user}
      emailVerificationEnabled={isEmailVerificationEnabled()}
    />
  );
}

export default function AccountPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <section className="border-b border-[#4c3525] bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#decbb7] transition-colors hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={13} />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/dashboard/billing"
              className="font-medium text-[#e7ba8c] hover:underline"
            >
              Manage Billing →
            </Link>
          </div>

          <div className="mt-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#563d2b] bg-[#241811] px-2.5 py-0.5 text-[11px] font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={12} />
              <span>Account</span>
            </span>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-3xl">
              My Account
            </h1>
            <p className="mt-1.5 text-sm text-[#decbb7]">
              Manage your profile details, subscription billing, saved tools, and alerts.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 min-h-[540px]">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />
          }
        >
          <AccountLiveBody />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
