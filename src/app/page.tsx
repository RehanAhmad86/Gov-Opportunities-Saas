import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { Suspense } from "react";
import CategoryExplorerSection from "@/components/home/CategoryExplorerSection";
import ContactSection from "@/components/home/ContactSection";
import GovernanceTrustSection from "@/components/home/GovernanceTrustSection";
import HeroSection from "@/components/home/HeroSection";
import HomeStatesMapSection from "@/components/home/HomeStatesMapSection";
import HouseholdAidLifecycleSection from "@/components/home/HouseholdAidLifecycleSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import PlatformBenefitsSection from "@/components/home/PlatformBenefitsSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildHomeJsonLd } from "@/lib/seo/schema";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/",
  title: "Grab Grant — Find US Grants, Funding & Eligibility Rules",
  description:
    "Find US federal and state grants, funding programs, federal contracts, and 2026–2027 eligibility calculators with official .gov links in all 50 states.",
  useAbsoluteTitle: true,
});

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd data={buildHomeJsonLd()} />
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <CategoryExplorerSection />
        <Suspense
          fallback={
            <section className="border-b border-[#e4d8c8] bg-[#faf6f0] px-4 py-8 sm:px-6 lg:px-8">
              <div className="mx-auto h-[420px] max-w-7xl animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
            </section>
          }
        >
          <HomeStatesMapSection />
        </Suspense>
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
