import Link from "next/link";
import { ArrowRightIcon, CategoryIcon, CompassIcon, ShieldCheckIcon } from "@/components/ui/Icons";

const TOP_CATEGORIES = [
  { label: "Financial Assistance", href: "/grants/categories/financial-assistance" },
  { label: "Housing & Shelter", href: "/grants/categories/housing-assistance" },
  { label: "Healthcare & Medical", href: "/grants/categories/healthcare-and-medical-support" },
  { label: "Education & Scholarships", href: "/grants/categories/education-and-scholarships" },
  { label: "Disability & Veterans", href: "/grants/categories/disability-and-veterans-support" },
  { label: "Disaster & 211 Community", href: "/grants/categories/other-government-community" },
];

const TOOLS_AND_LINKS = [
  { label: "Aid & Grant Matcher", href: "/grants/finder" },
  { label: "2026–27 Calculators Hub", href: "/grants/calculators" },
  { label: "Local Help Directory", href: "/grants/local-help" },
  { label: "Deadlines & Policy Alerts", href: "/grants/alerts" },
  { label: "Use-Case Playbooks", href: "/grants/use-cases" },
  { label: "Membership Plans & Pricing", href: "/grants/pricing" },
];

const TRUST_AND_LEGAL_LINKS = [
  { label: "About GrabGrant", href: "/about" },
  { label: "Editorial Policy", href: "/editorial-policy" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Use", href: "/terms" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#4c3525] bg-[#1e140e] text-[#fbf7f2]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-9 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Brand & Trust Summary */}
        <div className="min-w-0 sm:col-span-2 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#563d2b] bg-[#2f2016] text-[#e7ba8c]">
              <CompassIcon size={17} />
            </span>
            <span className="text-base font-bold tracking-tight text-[#fbf7f2]">
              GrabGrant
            </span>
          </div>
          <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#decbb7] sm:text-sm">
            Direct official links, eligibility rules, and document checklists across
            Federal, State, and County/City public support—with zero brokerage
            or consultancy fees.
          </p>
          <div className="mt-3.5 inline-flex items-center gap-2 rounded-md border border-[#4c3525] bg-[#2b1d14] px-3 py-1.5 text-[11px] font-medium text-[#e7ba8c]">
            <ShieldCheckIcon size={13} />
            <span>Official portals prioritized · Nonprofits labeled separately</span>
          </div>
        </div>

        {/* Popular Categories (6 concise highlights + View All link) */}
        <div className="min-w-0 lg:col-span-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
            Popular Categories
          </h3>
          <ul className="mt-2.5 grid grid-cols-1 gap-y-2 text-xs sm:grid-cols-2 sm:gap-x-4 sm:text-sm">
            {TOP_CATEGORIES.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group inline-flex items-center gap-2 text-[#decbb7] transition-colors hover:text-[#fbf7f2]"
                >
                  <CategoryIcon
                    slug={link.href}
                    size={13}
                    className="shrink-0 text-[#b3743c] transition-colors group-hover:text-[#e7ba8c]"
                  />
                  <span>{link.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/#categories"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#e7ba8c] hover:underline"
          >
            <span>Browse all categories</span>
            <ArrowRightIcon size={12} />
          </Link>
        </div>

        {/* Tools & Navigation */}
        <div className="min-w-0 lg:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
            Tools &amp; Directory
          </h3>
          <ul className="mt-2.5 space-y-2 text-xs sm:text-sm">
            {TOOLS_AND_LINKS.map((link) => (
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
      <div className="border-t border-[#3a281c] px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 text-[11px] text-[#decbb7] sm:text-xs lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <p>&copy; 2026 GrabGrant. Discovery &amp; eligibility guidance only.</p>
            <nav aria-label="Trust and legal links" className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {TRUST_AND_LEGAL_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-[#decbb7] underline-offset-2 transition-colors hover:text-[#fbf7f2] hover:underline"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <p className="text-[#c5af99]">
            GrabGrant is an independent private platform and is not affiliated with any U.S. government agency.
          </p>
        </div>
      </div>
    </footer>
  );
}
