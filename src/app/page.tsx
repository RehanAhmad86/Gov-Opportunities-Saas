import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import CategoryExplorerSection from "@/components/home/CategoryExplorerSection";
import ContactSection from "@/components/home/ContactSection";
import GovernanceTrustSection from "@/components/home/GovernanceTrustSection";
import HeroSection from "@/components/home/HeroSection";
import HouseholdAidLifecycleSection from "@/components/home/HouseholdAidLifecycleSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildHomeJsonLd } from "@/lib/seo/schema";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/",
  title: "GrabGrant — US Grants, Public Aid & Eligibility Guide",
  description:
    "Discover US federal, state, and local grants, safety-net aid programs, and eligibility tools with direct official government application links.",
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
        <HouseholdAidLifecycleSection />
        <GovernanceTrustSection />
        <HowItWorksSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  );
}
