import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/terms",
  title: "Terms of Use",
  description:
    "Read the GrabGrant Terms of Use covering independent grant discovery, eligibility estimates, membership subscriptions, and portal links.",
});

export default function TermsOfUsePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/terms",
          name: "Terms of Use",
          description:
            "Read the GrabGrant Terms of Use covering independent grant discovery, eligibility estimates, membership subscriptions, and portal links.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Terms of Use", pathname: "/terms" },
          ],
        })}
      />
      <SiteHeader />

      <section className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] px-4 py-10 text-[#fbf7f2] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
            Effective Date: December 8, 2026
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
            Terms of Use
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#decbb7]">
            Terms governing access to GrabGrant US grant directories, calculators,
            and membership workspace tools.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-9 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            1. Independent Information Service
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant is an independent private platform and is not affiliated with
            any U.S. government agency. All grant summaries, checklists, and
            calculator estimates are provided for educational and discovery
            purposes only. Official government and nonprofit agencies make all final
            decisions regarding funding eligibility and awards.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            2. Direct Application Policy
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant links directly to official application portals and never charges
            contingency commissions, brokerage percentages, or filing fees for
            submitting government benefit forms.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            3. Membership Plans &amp; Acceptable Use
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Memberships grant personal or organizational access to GrabGrant search,
            tracking, PDF export, and alert tools subject to plan quotas. Automated
            bulk scraping, credential sharing, or reselling directory exports is
            prohibited. For billing or support inquiries, contact{" "}
            <a
              href="mailto:support@grabgrant.com"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              support@grabgrant.com
            </a>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
