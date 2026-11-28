import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import CategoryExplorerSection from "@/components/home/CategoryExplorerSection";
import GovernanceTrustSection from "@/components/home/GovernanceTrustSection";
import HeroSection from "@/components/home/HeroSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <CategoryExplorerSection />
        <GovernanceTrustSection />
        <HowItWorksSection />
      </main>
      <SiteFooter />
    </div>
  );
}
