import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

const TERMS_DESCRIPTION =
  "Read the GrabGrant Terms of Use covering independent eligibility-estimation software, grant-readiness workspace subscriptions, cancellations, our 7-day refund policy, and acceptable use.";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/terms",
  title: "Terms of Use",
  description: TERMS_DESCRIPTION,
});

export default function TermsOfUsePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/terms",
          name: "Terms of Use",
          description: TERMS_DESCRIPTION,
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
            Effective Date: December 9, 2026
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
            Terms of Use
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#decbb7]">
            Terms governing access to GrabGrant U.S. eligibility-estimation
            calculators, grant-readiness workspace tools, alerts, subscriptions,
            cancellations, and refunds.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-9 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            1. Independent Information Service &amp; Eligibility
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant is an independent private SaaS platform and is not affiliated
            with any U.S. government agency. All grant summaries, checklists, and
            calculator estimates are provided strictly as research and organizational
            software. Official government and nonprofit agencies retain sole authority
            over eligibility determinations and funding awards. You must be at least
            18 years old (or legally authorized to act on behalf of a business or
            nonprofit entity) to create a paid membership account.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            2. Direct Application Policy &amp; No Brokerage
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant links users directly to official government and verified
            nonprofit application portals. We do not submit applications on your
            behalf, act as a grant consultant, lender, legal representative, or
            broker, guarantee funding approval, or charge contingency commissions or
            filing fees.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            3. Subscriptions, Auto-Renewal &amp; Cancellation Policy
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Paid memberships (Basic, Professional, and Premium) are billed in U.S.
            Dollars (USD) on a recurring monthly or annual cycle through our
            authorized third-party Merchant of Record and payment processor, with
            applicable sales taxes/VAT handled at checkout. Unless canceled before
            the renewal date, subscriptions renew automatically at the end of each
            billing period.
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            You may cancel anytime directly inside your Billing dashboard or by
            emailing{" "}
            <a
              href="mailto:support@grabgrant.com"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              support@grabgrant.com
            </a>
            . Cancellation stops all future recurring charges immediately while
            keeping your paid access active until the end of your current paid
            period. Saved pipeline entries and calculator checks are never deleted
            when a paid subscription ends.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            4. Refund Policy &amp; Billing Inquiries
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            First-time paid subscription purchases qualify for a{" "}
            <strong>full refund within 7 calendar days</strong> of the initial
            transaction date if the service does not meet your expectations. Verified
            duplicate charges or technical billing errors are always refunded in
            full.
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Subsequent automatic renewal charges and partial unused billing periods
            are generally non-refundable once the renewal window begins, except where
            required by applicable consumer law or for accidental renewals reported
            within 48 hours. To request a refund, email{" "}
            <a
              href="mailto:support@grabgrant.com"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              support@grabgrant.com
            </a>{" "}
            with your account email or order reference before initiating a card
            dispute so we can resolve your request promptly.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            5. Acceptable Use &amp; License Boundaries
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Memberships grant personal or single-organization access to GrabGrant
            eligibility estimators, readiness tracking, alerts, and PDF export tools subject to
            applicable plan quotas. Automated bulk scraping, unauthorized credential
            sharing, or reselling GrabGrant software outputs or PDF exports as a
            competing service is strictly prohibited.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            6. Disclaimer of Warranties &amp; Limitation of Liability
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant software and public-data summaries are provided on an &ldquo;as
            is&rdquo; and &ldquo;as available&rdquo; basis. While we regularly sync
            and verify official agency portals, program rules and closing dates may
            change without advance agency notice; always confirm final deadlines on
            the administering agency&apos;s official website. To the maximum extent
            permitted by law, GrabGrant&apos;s total aggregate liability arising out
            of your use of the platform is limited to the subscription fees you paid
            to GrabGrant during the twelve (12) months preceding the claim (or $100
            USD if no paid fees were incurred).
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            7. Governing Law, Updates &amp; Contact
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            These Terms are governed by applicable United States federal law and
            general commercial principles without regard to conflict-of-law rules. We
            may update these Terms periodically by revising the Effective Date above.
            Review our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link
              href="/editorial-policy"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              Editorial Policy
            </Link>
            , or contact us at{" "}
            <a
              href="mailto:support@grabgrant.com"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              support@grabgrant.com
            </a>{" "}
            with any billing or legal questions.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
