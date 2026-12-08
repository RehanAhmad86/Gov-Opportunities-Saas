import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon } from "@/components/ui/Icons";

export default function OpportunityNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <span className="rounded-full bg-[#f3ece2] px-3 py-1 font-mono text-xs font-bold text-[#764827]">
          404 · LISTING NOT FOUND
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-[#1f140e] sm:text-3xl">
          We couldn&apos;t find that assistance listing
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#594436]">
          The programme slug may have changed or is not yet ingested into MongoDB Atlas.
          Browse our live Financial Assistance directory to search active records.
        </p>
        <Link
          href="/grants/categories/financial-assistance"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#5c371d] px-5 py-2.5 text-sm font-semibold text-[#ffffff] hover:bg-[#462915]"
        >
          <ChevronLeftIcon size={15} />
          <span>Back to Financial Assistance Directory</span>
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
