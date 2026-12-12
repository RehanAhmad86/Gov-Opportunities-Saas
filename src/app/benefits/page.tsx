import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  CompassIcon,
  FileListIcon,
  LayersIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersFamilyIcon,
} from "@/components/ui/Icons";
import {
  BENEFIT_COMPARISON_ROWS,
  BENEFIT_USE_CASES,
  PLATFORM_SERVICES,
  type PlatformServiceItem,
} from "@/config/platform/services-catalog";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

const BENEFITS_DESCRIPTION =
  "Explore all GrabGrant SaaS tools and member benefits: 7 eligibility calculators, Grant Pipeline tracking, printable PDF reports, statutory threshold references, deadline alerts, and custom research requests.";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/benefits",
  title: "All Services & Member Benefits",
  description: BENEFITS_DESCRIPTION,
});

function BenefitServiceIcon({
  iconKey,
}: {
  iconKey: PlatformServiceItem["iconKey"];
}) {
  switch (iconKey) {
    case "search":
      return <SearchIcon size={18} />;
    case "calculator":
      return <CalculatorIcon size={18} />;
    case "pipeline":
      return <LayersIcon size={18} />;
    case "pdf":
      return <FileListIcon size={18} />;
    case "stacking":
      return <ShieldCheckIcon size={18} />;
    case "calendar":
      return <CalendarIcon size={18} />;
    case "local":
      return <MapPinIcon size={18} />;
    case "request":
      return <CompassIcon size={18} />;
  }
}

export default function BenefitsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/benefits",
          name: "All Services & Member Benefits",
          description: BENEFITS_DESCRIPTION,
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "All Benefits", pathname: "/benefits" },
          ],
        })}
      />
      <SiteHeader />

      {/* Dark Editorial Hero */}
      <section className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] px-4 py-8 text-[#fbf7f2] sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#2f2016] px-3 py-1 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
          >
            <ChevronLeftIcon size={13} />
            <span>Back to Home</span>
          </Link>

          <div className="mt-4 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>GrabGrant Platform Benefits</span>
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Every service, tool, and benefit inside GrabGrant.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Built to save hours of searching across disconnected government websites—with
              verified official links, plain-English rules, eligibility tools, and an organized
              member workspace.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/grants/pricing"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] sm:text-sm"
              >
                <span>Compare Paid Plans ($19–$49/mo)</span>
                <ArrowRightIcon size={14} />
              </Link>
              <Link
                href="/grants/finder"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#6e4b31] bg-[#2f2016] px-5 py-2.5 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] sm:text-sm"
              >
                <span>Open Aid Matcher</span>
                <ArrowRightIcon size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 py-9 sm:px-6 lg:px-8">
        {/* 1. Core Services Grid */}
        <section aria-labelledby="all-services-heading">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
              Core Platform Tools
            </p>
            <h2
              id="all-services-heading"
              className="mt-1 text-xl font-semibold text-[#1f140e] sm:text-2xl"
            >
              8 Services Designed for Real Applications
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_SERVICES.map((service) => (
              <div
                key={service.id}
                className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f3ece2] text-[#5c371d]">
                    <BenefitServiceIcon iconKey={service.iconKey} />
                  </span>
                  <span className="rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#764827]">
                    {service.tierLabel}
                  </span>
                </div>

                <h3 className="mt-3.5 text-base font-semibold text-[#1f140e]">
                  {service.title}
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#594436] sm:text-[13px]">
                  {service.summary}
                </p>
                <Link
                  href={service.href}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                >
                  <span>{service.ctaLabel}</span>
                  <ArrowRightIcon size={12} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Audience Use Cases */}
        <section aria-labelledby="who-it-helps-heading">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
                Who GrabGrant Helps
              </p>
              <h2
                id="who-it-helps-heading"
                className="mt-1 text-xl font-semibold text-[#1f140e] sm:text-2xl"
              >
                Tailored Coverage Across Every Life Stage &amp; Organization
              </h2>
            </div>
            <Link
              href="/grants/use-cases"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
            >
              <span>Browse All Use-Case Playbooks</span>
              <ArrowRightIcon size={12} />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFIT_USE_CASES.map((uc) => (
              <Link
                key={uc.href}
                href={uc.href}
                className="group flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#764827]">
                    <UsersFamilyIcon size={15} />
                    <span>Use-Case Playbook</span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-[#1f140e] group-hover:text-[#5c371d]">
                    {uc.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#594436] sm:text-[13px]">
                    {uc.summary}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d]">
                  <span>View Playbook</span>
                  <ArrowRightIcon size={12} />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Free vs Paid Quick Comparison Table */}
        <section
          aria-labelledby="plan-comparison-heading"
          className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
                Free Access vs. Paid Workspace Plans
              </p>
              <h2
                id="plan-comparison-heading"
                className="mt-1 text-xl font-semibold text-[#1f140e]"
              >
                Workspace Tools &amp; Automation by Tier
              </h2>
            </div>
            <Link
              href="/grants/pricing"
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
            >
              <span>Choose Your Plan</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          <div className="mt-5 overflow-x-auto rounded-xl border border-[#e4d8c8]">
            <table className="w-full min-w-[660px] text-left text-xs sm:text-[13px]">
              <thead className="bg-[#f3ece2] text-[#3f2d22]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Benefit / Service</th>
                  <th className="px-4 py-3 font-semibold">Free ($0)</th>
                  <th className="px-4 py-3 font-semibold">Basic ($19/mo)</th>
                  <th className="px-4 py-3 font-semibold text-[#5c371d]">
                    Professional ($29/mo)
                  </th>
                  <th className="px-4 py-3 font-semibold">Premium ($49/mo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4d8c8] bg-[#ffffff] text-[#1f140e]">
                {BENEFIT_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-4 py-3 font-medium text-[#1f140e]">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3 text-[#594436]">{row.free}</td>
                    <td className="px-4 py-3 text-[#3f2d22]">{row.basic}</td>
                    <td className="bg-amber-50/40 px-4 py-3 font-medium text-[#1f140e]">
                      {row.professional}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1f140e]">
                      {row.premium}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2 text-xs text-[#3f2d22]">
              <CheckCircleIcon
                size={15}
                className="mt-0.5 shrink-0 text-[#5c371d]"
              />
              <span>
                <strong>No consulting fees or lock-in:</strong> Cancel anytime in your
                Billing dashboard. First-time purchases include a 7-day refund policy.
              </span>
            </div>
            <Link
              href="/grants/pricing"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
            >
              <span>See Pricing &amp; Start</span>
              <ArrowRightIcon size={12} />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
