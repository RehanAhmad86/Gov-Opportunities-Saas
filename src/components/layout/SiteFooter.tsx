import Link from "next/link";
import { ArrowRightIcon, CompassIcon, ShieldCheckIcon } from "@/components/ui/Icons";

const POPULAR_ANCHORS = [
  { label: "Financial & Food Aid (01 · Live)", href: "/categories/financial-assistance" },
  { label: "Housing & Section 8 (02 · Live)", href: "/categories/housing-assistance" },
  { label: "Healthcare & Medicare (03 · Live)", href: "/categories/healthcare-and-medical-support" },
  { label: "Energy & Utility Aid (05 · Live)", href: "/categories/energy-and-utility-assistance" },
  { label: "EV & Transportation (06 · Live)", href: "/categories/ev-and-transportation-incentives" },
  { label: "Education & Scholarships (07 · Live)", href: "/categories/education-and-scholarships" },
  { label: "Free Training & Skills (08 · Live)", href: "/categories/free-training-and-skill-dev" },
  { label: "Legal Assistance & Aid (09 · Live)", href: "/categories/legal-assistance" },
  { label: "Business Grants & SBA (10 · Live)", href: "/categories/business-grants-and-funding" },
  { label: "Nonprofit & NGO Funding (11 · Live)", href: "/categories/nonprofit-and-ngo-funding" },
  { label: "Employment & UI Aid (12 · Live)", href: "/categories/employment-and-unemployment" },
  { label: "Agriculture & Rural Dev (13 · Live)", href: "/categories/agriculture-and-rural-dev" },
  { label: "Environment & Sustainability (14 · Live)", href: "/categories/environment-and-sustainability" },
  { label: "Seniors & Retirement (15 · Live)", href: "/categories/senior-citizens-and-retirement" },
];

const PLATFORM_LINKS = [
  { label: "Live Financial Aid (Cat. 01)", href: "/categories/financial-assistance" },
  { label: "2026 FPL Calculator", href: "/categories/financial-assistance?tab=calculator" },
  { label: "Full Coverage Directory", href: "/#categories" },
  { label: "Federal, State & Local", href: "/#gov-levels" },
  { label: "How Discovery Works", href: "/#how-it-works" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#4c3525] bg-[#1e140e] text-[#fbf7f2]">
      {/* Civic Integrity & Direct Official Link Banner */}
      <div className="border-b border-[#3a281c] bg-[#2b1d14] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#e7ba8c]">
              Built for Transparent Discovery
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-3xl">
              Direct links to official portals. Zero consultancy fees.
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#decbb7]">
              FindGovAid structures eligibility rules, document checklists, and verified local
              service offices across every major public benefit and grant domain so you can
              apply directly on official government websites.
            </p>
          </div>
          <Link
            href="/categories/financial-assistance"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c]"
          >
            <span>Explore Live Cat. 01</span>
            <ArrowRightIcon size={16} />
          </Link>
        </div>
      </div>

      {/* Main Directory Footer Grid */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="min-w-0 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#563d2b] bg-[#2f2016] text-[#e7ba8c]">
              <CompassIcon size={18} />
            </span>
            <span className="text-lg font-bold tracking-tight text-[#fbf7f2]">
              FindGovAid
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#decbb7]">
            US public assistance, grant, rebate, tax-credit, training, legal aid, and verified
            community service discovery across Federal, State, and County/City governments.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#4c3525] bg-[#2b1d14] px-3 py-1.5 text-xs font-medium text-[#e7ba8c]">
            <ShieldCheckIcon size={14} />
            <span>Official sources prioritized · Nonprofits labeled separately</span>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
            Homepage Sections
          </h3>
          <ul className="mt-3 space-y-2.5 text-sm">
              {PLATFORM_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[#decbb7] transition-colors hover:text-[#fbf7f2]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 sm:col-span-2 lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
              Core Coverage Highlights
            </h3>
            <ul className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:grid-cols-1">
              {POPULAR_ANCHORS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[#decbb7] transition-colors hover:text-[#fbf7f2]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </div>

      {/* Bottom Legal & Boundaries Strip */}
      <div className="border-t border-[#3a281c] px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 text-xs text-[#decbb7] sm:flex-row sm:items-center">
          <p>&copy; 2026 FindGovAid. Discovery &amp; eligibility guidance only.</p>
          <p className="text-[#c5af99]">
            Not affiliated with any government agency. We never file applications on your behalf.
          </p>
        </div>
      </div>
    </footer>
  );
}
