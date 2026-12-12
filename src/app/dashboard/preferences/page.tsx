import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import PreferencesWorkspace from "@/components/workspace/PreferencesWorkspace";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { isEmailVerificationEnabled } from "@/config/auth/security-policy";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { getAlertMatchPreview } from "@/services/notifications/digest-matcher.service";
import { getOrInitUserPreference } from "@/services/workspace/preferences.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Aid Preferences, Email Alerts & Calendar Feed",
  description:
    "Configure your state, grant categories, email digest cadence, deadline triggers, saved search presets, and private .ics calendar sync.",
});

async function PreferencesLiveBody() {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/dashboard/preferences");
  }

  const { entitlements } = getUserEntitlementSummary(session.user);
  const preference = await getOrInitUserPreference(session.user);
  const preview = await getAlertMatchPreview(preference);

  return (
    <PreferencesWorkspace
      user={session.user}
      initialPreference={preference}
      initialPreview={preview}
      entitlements={entitlements}
      emailVerificationEnabled={isEmailVerificationEnabled()}
    />
  );
}

export default function PreferencesDashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 font-medium hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>Back to Account Overview</span>
            </Link>
            <Link
              href="/dashboard/billing"
              className="font-medium text-[#e7ba8c] hover:underline"
            >
              Plan &amp; Quota Limits →
            </Link>
          </div>

          <div className="mt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>Personalized Alerts &amp; Calendar</span>
            </div>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#fbf7f2]">
              Aid Preferences &amp; Email Alerts
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#decbb7]">
              Choose the states, categories, and aid types you care about to get
              proactive alerts when matching grants open or deadlines approach.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />
          }
        >
          <PreferencesLiveBody />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
