import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/privacy",
  title: "Privacy Policy",
  description:
    "Review how GrabGrant collects, stores, and protects account preferences, saved searches, and alert settings without storing sensitive SSNs.",
});

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/privacy",
          name: "Privacy Policy",
          description:
            "Review how GrabGrant collects, stores, and protects account preferences, saved searches, and alert settings without storing sensitive SSNs.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Privacy Policy", pathname: "/privacy" },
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
            Privacy Policy
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#decbb7]">
            Clear rules explaining what GrabGrant collects, what we never collect,
            and how your workspace data stays protected.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-9 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            Information You Provide
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            When you create a GrabGrant account or configure alerts, we store your
            name or display label, email address, optional home state selection,
            saved pipeline entries, saved calculator scenarios, and alert preferences.
            We never ask for or store Social Security Numbers (SSNs), bank account
            numbers, tax return uploads, or government ID scans.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            Payments &amp; Subscriptions
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Paid memberships are billed in USD through our third-party payment
            processor. GrabGrant does not store raw credit card numbers on its
            application servers.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            Cookies, Email Alerts &amp; Data Deletion
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant uses strictly necessary HTTP-only session cookies to keep you
            signed in securely and enforce trial-search fairness. Every digest email
            includes a one-click unsubscribe link. You can request account data export
            or deletion anytime by emailing{" "}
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
