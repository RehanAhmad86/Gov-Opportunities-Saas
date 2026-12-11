import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import CategoryExplorerSection from "@/components/home/CategoryExplorerSection";
import ContactSection from "@/components/home/ContactSection";
import GovernanceTrustSection from "@/components/home/GovernanceTrustSection";
import HeroSection from "@/components/home/HeroSection";
import HouseholdAidLifecycleSection from "@/components/home/HouseholdAidLifecycleSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import PlatformBenefitsSection from "@/components/home/PlatformBenefitsSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ShieldCheckIcon } from "@/components/ui/Icons";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildHomeJsonLd } from "@/lib/seo/schema";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/",
  title: "GrabGrant — Find US Grants, Funding & Eligibility Rules",
  description:
    "Find US federal and state grants, funding programs, SAM.gov contracts, and 2026–2027 eligibility calculators with official .gov links across all 50 states free.",
  useAbsoluteTitle: true,
});

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd data={buildHomeJsonLd()} />
      <SiteHeader />
      <main className="flex-1">
        {/* Independent Platform & Non-Filing Disclosure Banner */}
        <aside
          aria-label="Independent platform disclosure"
          className="border-b border-[#3a281c] bg-[#19100b] text-[#decbb7]"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1.5 px-3 py-2 text-center text-[11px] leading-snug sm:px-6 md:flex-row md:gap-4 md:text-left lg:px-8 lg:text-xs">
            <p className="flex items-start justify-center gap-1.5 md:items-center md:justify-start">
              <ShieldCheckIcon
                size={14}
                className="mt-0.5 shrink-0 text-[#e7ba8c] md:mt-0"
              />
              <span>
                <strong className="font-semibold text-[#fbf7f2]">
                  Independent private platform:
                </strong>{" "}
                Not affiliated with any U.S. government agency. We never submit
                applications, charge brokerage fees, or guarantee funding.
              </span>
            </p>
            <nav
              aria-label="Compliance links"
              className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#e7ba8c]"
            >
              <Link href="/about" className="hover:underline">
                About
              </Link>
              <Link href="/editorial-policy" className="hover:underline">
                Editorial Policy
              </Link>
              <Link href="/terms" className="hover:underline">
                Terms &amp; Refunds
              </Link>
            </nav>
          </div>
        </aside>
        <HeroSection />
        <CategoryExplorerSection />
        <PlatformBenefitsSection />
        <HouseholdAidLifecycleSection />
        <GovernanceTrustSection />
        <HowItWorksSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  );
}
