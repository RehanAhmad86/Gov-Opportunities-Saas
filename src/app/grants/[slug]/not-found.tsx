import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ArrowRightIcon, ChevronLeftIcon } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Grant Program Not Found",
  description:
    "This grant or assistance program URL is unavailable. Search active US federal and state programs on GrabGrant.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function OpportunityNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <span className="rounded-full bg-[#f3ece2] px-3 py-1 font-mono text-xs font-bold text-[#764827]">
          404 · PROGRAM NOT FOUND
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-[#1f140e] sm:text-3xl">
          We couldn&apos;t find that assistance program
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#594436]">
          The program slug may have changed or is not currently in our public
          reference catalog. Browse active programs or search nationwide below.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/grants/finder"
            className="inline-flex items-center gap-2 rounded-full bg-[#5c371d] px-5 py-2.5 text-sm font-semibold text-[#ffffff] hover:bg-[#462915]"
          >
            <span>Search Aid &amp; Grant Finder</span>
            <ArrowRightIcon size={14} />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#cbb8a0] bg-[#ffffff] px-5 py-2.5 text-sm font-semibold text-[#3f2d22] hover:bg-[#f3ece2]"
          >
            <ChevronLeftIcon size={15} />
            <span>Back to Home</span>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
