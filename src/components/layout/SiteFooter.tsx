import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CategoryIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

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
  { label: "Browse Grants by US State", href: "/grants/states" },
  { label: "Federal RFPs & Contracts", href: "/rfps" },
  { label: "Research & PhD Funding", href: "/research" },
  { label: "Global Development Funding", href: "/global-funding" },
  { label: "2026–27 Calculators Hub", href: "/grants/calculators" },
  { label: "Document Readiness Quiz", href: "/grants/readiness" },
  { label: "Local Assistance Offices", href: "/grants/local-help" },
  { label: "Deadlines & Policy Alerts", href: "/grants/alerts" },
  { label: "Use-Case Playbooks", href: "/grants/use-cases" },
  { label: "All Services & Benefits", href: "/benefits" },
  { label: "Membership Plans & Pricing", href: "/grants/pricing" },
];

const TRUST_AND_LEGAL_LINKS = [
  { label: "About Grab Grant", href: "/about" },
  { label: "Editorial Policy", href: "/editorial-policy" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Refunds", href: "/terms" },
];

export default function SiteFooter() {
  return (
    <footer
      aria-label="Site footer"
      className="mt-auto border-t border-[#4c3525] bg-[#1e140e] text-[#fbf7f2]"
    >
      {/* Main Structured Grid */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-12">
        {/* Brand & Trust Summary */}
        <div className="min-w-0 sm:col-span-2 lg:col-span-4 lg:pr-4">
          <Link
            href="/"
            className="inline-flex flex-col items-start rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e]"
          >
            <Image
              src="/brand/grabgrant-lockup-light-on-dark.png"
              alt="Grab Grant"
              width={552}
              height={144}
              className="h-8 w-auto sm:h-9"
            />
            <span className="mt-1.5 text-[11px] font-medium tracking-wide text-[#decbb7]">
              US Public Aid Workspace, Calculators &amp; Alerts
            </span>
          </Link>

          <p className="mt-3.5 max-w-sm text-[13px] leading-relaxed text-[#decbb7]">
            Direct official links, eligibility rules, and document checklists across
            Federal, State, and County/City public support—with zero brokerage
            or consultancy fees.
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#4c3525] bg-[#291b12] px-3 py-1.5 text-[11px] font-medium text-[#e7ba8c]">
            <ShieldCheckIcon size={13} className="shrink-0" />
            <span>Official portals prioritized · Nonprofits labeled separately</span>
          </div>
        </div>

        {/* Popular Categories */}
        <div className="min-w-0 lg:col-span-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e7ba8c]">
            Popular Categories
          </h2>
          <ul className="mt-3.5 space-y-2.5 text-[13px]">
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
            className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#e7ba8c] transition-colors hover:text-[#fbf7f2] hover:underline"
          >
            <span>Browse all categories</span>
            <ArrowRightIcon size={12} />
          </Link>
        </div>

        {/* Tools & Workspace */}
        <div className="min-w-0 lg:col-span-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e7ba8c]">
            Tools &amp; Workspace
          </h2>
          <ul className="mt-3.5 space-y-2.5 text-[13px]">
            {TOOLS_AND_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-block text-[#decbb7] transition-colors hover:text-[#fbf7f2]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Trust, Legal & Support */}
        <div className="min-w-0 sm:col-span-2 lg:col-span-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e7ba8c]">
            Trust &amp; Legal
          </h2>
          <ul className="mt-3.5 grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] lg:grid-cols-1">
            {TRUST_AND_LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-block text-[#decbb7] transition-colors hover:text-[#fbf7f2]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href="mailto:support@grabgrant.com"
                className="inline-block text-[#e7ba8c] transition-colors hover:text-[#fbf7f2] hover:underline"
              >
                support@grabgrant.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal & Independence Strip */}
      <div className="border-t border-[#3a281c] bg-[#18100b] px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-1.5 text-xs text-[#c5af99] lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <p className="text-[#decbb7]">
            &copy; 2026 Grab Grant (GrabGrant). Discovery &amp; eligibility guidance only.
          </p>
          <p className="lg:text-right">
            Independent private platform: Not affiliated with any U.S. government agency. We never submit applications, charge brokerage fees, or guarantee funding.
          </p>
        </div>
      </div>
    </footer>
  );
}
