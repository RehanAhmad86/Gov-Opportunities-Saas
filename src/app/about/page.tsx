import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/about",
  title: "About GrabGrant — Eligibility & Grant-Readiness SaaS",
  description:
    "Learn how GrabGrant builds independent US eligibility-estimation calculators, grant-readiness checklists, pipeline trackers, and verified official .gov program references.",
});

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/about",
          name: "About GrabGrant — Eligibility & Grant-Readiness SaaS",
          description:
            "Learn how GrabGrant builds independent US eligibility-estimation calculators, grant-readiness checklists, pipeline trackers, and verified official .gov program references.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "About GrabGrant", pathname: "/about" },
          ],
        })}
      />
      <SiteHeader />

      <section className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] px-4 py-10 text-[#fbf7f2] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-xs font-semibold text-[#e7ba8c]">
            <ShieldCheckIcon size={13} />
            <span>Independent Eligibility &amp; Grant-Readiness SaaS</span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
            About GrabGrant
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#decbb7] sm:text-base">
            GrabGrant is an independent eligibility-estimation and grant-readiness
            SaaS workflow platform helping US households, students, seniors, veterans,
            small businesses, and nonprofits calculate published thresholds, prepare
            documents, and track official deadlines.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-9 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            Independent Status &amp; Mission
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            GrabGrant is an independent private platform and is not affiliated with
            any U.S. government agency. We do not submit applications on your behalf,
            charge brokerage fees, or act as a lender or legal representative. Every
            indexed program highlights verified official{" "}
            <span className="font-semibold">.gov</span>, state agency, or vetted
            nonprofit application portals so users apply directly at the source.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            What Makes GrabGrant Different
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-[#3f2d22]">
            <li className="flex items-start gap-2.5">
              <CheckCircleIcon size={17} className="mt-0.5 shrink-0 text-[#5c371d]" />
              <span>
                <strong>Grants vs. Repayable Loans Marked Clearly:</strong>{" "}
                Non-repayable grants and safety-net benefits are always labeled apart
                from repayable loans (such as SBA 7(a)/504, USDA FSA farm loans, or
                disaster loans).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircleIcon size={17} className="mt-0.5 shrink-0 text-[#5c371d]" />
              <span>
                <strong>Federal, State &amp; Local Coverage:</strong> Browse across
                all aid and grant categories spanning federal agencies, all 50 states
                plus DC, and county or municipal intake offices.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <BuildingIcon size={17} className="mt-0.5 shrink-0 text-[#5c371d]" />
              <span>
                <strong>Primary Source Verification:</strong> Program records sync
                with official US sources including USA.gov, Grants.gov,
                FederalRegister.gov, USAspending.gov, ASPE Poverty Guidelines, HUD,
                USDA, VA, SBA, and official state agency portals.
              </span>
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <h2 className="text-xl font-semibold text-[#1f140e]">
            Contact &amp; Editorial Corrections
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
            Notice an outdated deadline, broken portal URL, or state policy change?
            Email our verification team at{" "}
            <a
              href="mailto:support@grabgrant.com"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              support@grabgrant.com
            </a>{" "}
            or review our{" "}
            <Link
              href="/editorial-policy"
              className="font-semibold text-[#5c371d] underline underline-offset-2"
            >
              Editorial Policy
            </Link>
            .
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/grants/finder"
              className="inline-flex items-center gap-2 rounded-full bg-[#5c371d] px-5 py-2.5 text-xs font-semibold text-[#ffffff] hover:bg-[#462915]"
            >
              <span>Search US Grants &amp; Programs</span>
              <ArrowRightIcon size={14} />
            </Link>
            <Link
              href="/grants/local-help"
              className="inline-flex items-center gap-2 rounded-full border border-[#d4c1aa] bg-[#faf6f0] px-5 py-2.5 text-xs font-semibold text-[#3f2d22] hover:border-[#b3743c]"
            >
              <span>Find Local Intake Offices</span>
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
