import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ArrowRightIcon, ChevronLeftIcon } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Page Not Found",
  description:
    "The requested Grab Grant page could not be found. Browse US grants, funding programs, and eligibility tools from the main portal.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function RootNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <span className="rounded-full bg-[#f3ece2] px-3 py-1 font-mono text-xs font-bold text-[#764827]">
          404 · PAGE NOT FOUND
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-[#1f140e] sm:text-3xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#594436]">
          This URL may have moved or is no longer active. Explore live US grant
          programs and local assistance portals below.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#5c371d] px-5 py-2.5 text-sm font-semibold text-[#ffffff] hover:bg-[#462915]"
          >
            <ChevronLeftIcon size={15} />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/grants/finder"
            className="inline-flex items-center gap-2 rounded-full border border-[#cbb8a0] bg-[#ffffff] px-5 py-2.5 text-sm font-semibold text-[#3f2d22] hover:bg-[#f3ece2]"
          >
            <span>Open Aid &amp; Grant Finder</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
