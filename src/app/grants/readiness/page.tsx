import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import ReadinessWorkspace from "@/components/workspace/ReadinessWorkspace";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import { listAndSeedReadinessItems } from "@/services/workspace/readiness.service";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/grants/readiness",
  title: "Free Grant Document Readiness Quiz",
  description:
    "Answer 10 quick questions to check which grant documents you already have and what is missing for households, nonprofits, and small businesses.",
});

function ReadinessSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-20 animate-pulse rounded-2xl bg-[#ffffff]" />
      <div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />
    </div>
  );
}

async function PublicReadinessBody() {
  await connection();
  const session = await getCurrentUser().catch(() => null);

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ReadinessWorkspace
          initialItems={[]}
          accessLevel="none"
          initialAuthenticated={false}
        />
      </div>
    );
  }

  const { entitlements } = getUserEntitlementSummary(session.user);
  const baseUser = {
    fullName: session.user.fullName || "",
    email: session.user.email || "",
  };

  if (entitlements.readinessTrackerLevel === "none") {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ReadinessWorkspace
          initialItems={[]}
          accessLevel="none"
          initialAuthenticated
          initialUser={baseUser}
        />
      </div>
    );
  }

  const data = await listAndSeedReadinessItems(session.user);
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ReadinessWorkspace
        initialItems={data.items}
        accessLevel={data.level}
        initialAuthenticated
        initialUser={baseUser}
      />
    </div>
  );
}

export default function PublicReadinessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/grants/readiness",
          name: "Free Grant Document Readiness Quiz",
          description:
            "Take a free 10-question document readiness quiz to check what records you have ready and what is missing before applying for grants.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Document Readiness Quiz", pathname: "/grants/readiness" },
          ],
        })}
      />
      <SiteHeader />

      <main className="flex-1">
        <div className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] text-[#fbf7f2]">
          <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#2f2016] px-3 py-1 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              >
                <ChevronLeftIcon size={14} />
                <span>Home Overview</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-950/60 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <ShieldCheckIcon size={13} />
                <span>Free 10-Question Quiz · Zero Raw PII</span>
              </span>
            </div>

            <div className="mt-4 max-w-3xl">
              <h1 className="text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
                Grant Document Readiness Quiz
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#decbb7] sm:text-sm md:text-base">
                Answer 10 quick questions free to see which grant documents you already have and what is missing. Save custom fields and export printable PDFs on paid plans.
              </p>
            </div>
          </div>
        </div>

        <Suspense fallback={<ReadinessSkeleton />}>
          <PublicReadinessBody />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
