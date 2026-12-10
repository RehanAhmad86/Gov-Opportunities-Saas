import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import { ShieldCheckIcon } from "@/components/ui/Icons";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/editorial-policy",
  title: "Editorial Policy & Official Source Verification",
  description:
    "How GrabGrant verifies US grant rules, .gov portals, Assistance Listing (ALN) data, update cadence, and grant-vs-loan labels.",
});

export default function EditorialPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/editorial-policy",
          name: "Editorial Policy & Official Source Verification",
          description:
            "How GrabGrant verifies US grant rules, .gov portals, Assistance Listing (ALN) data, update cadence, and grant-vs-loan labels.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Editorial Policy", pathname: "/editorial-policy" },
          ],
        })}
      />
      <SiteHeader />

      <section className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] px-4 py-10 text-[#fbf7f2] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-xs font-semibold text-[#e7ba8c]">
            <ShieldCheckIcon size={13} />
            <span>YMYL Verification Standards</span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
            Editorial Policy &amp; Source Verification
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#decbb7] sm:text-base">
            Every program reference, eligibility estimator, and deadline alert on
            GrabGrant follows strict source-provenance and US regulatory
            accuracy rules.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-9 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            1. Official Primary Sources First
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            We prioritize official US federal domains (<span className="font-mono">.gov</span>),
            state government portals, municipal housing and workforce agencies, and
            vetted nonprofit resources (such as 211 networks, LSC legal aid, and IRS
            Form 990 records). Core ingestion feeds draw from Grants.gov,
            FederalRegister.gov, USAspending.gov, SAM.gov, OpenFEMA, ASPE Poverty
            Guidelines, and NREL/DOE datasets.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            2. Clear Grant vs. Loan &amp; Private Foundation Labeling
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Programs requiring repayment—such as SBA loans, FSA microloans, or
            federal disaster loans—are explicitly labeled as{" "}
            <strong>Loan — Must Be Repaid</strong> so applicants never confuse
            debt products with non-repayable grants or safety-net benefits. Private
            nonprofit foundations are separated visually from statutory government
            entitlements.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            3. Update Cadence &amp; Concluded Programs
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Each program displays its verification timestamp in US date format alongside
            statutory open/close dates. Expired statutory windows (for example, retired
            tax credits or closed emergency funds) are labeled as closed or concluded
            rather than hidden without context or presented as open aid.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            4. No Legal or Tax Advice &amp; Independence Disclosure
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant is an independent private SaaS platform and is not affiliated with
            any U.S. government agency. Content and rule-based calculator estimates are
            provided strictly for informational reference and grant-readiness workflow
            organization—not as tax, legal, or financial advice, nor as recommendations
            on what to claim or combine. Official administering agencies retain sole
            authority over eligibility determinations and funding awards. To request a
            correction, write to{" "}
            <a
              href="mailto:support@grabgrant.com"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              support@grabgrant.com
            </a>
            . Read our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link
              href="/terms"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              Terms of Use
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
