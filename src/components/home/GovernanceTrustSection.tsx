import Link from "next/link";
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckCircleIcon,
} from "@/components/ui/Icons";

const GOV_TIERS = [
  {
    level: "Federal",
    scope: "Nationwide",
    title: "National Grants & Benefits",
    summary:
      "Food, healthcare, education, disaster relief, veterans, and small-business programs.",
    href: "/grants/categories/financial-assistance?level=federal",
    cta: "Explore Federal",
  },
  {
    level: "State",
    scope: "All 50 States + DC",
    title: "State Aid, Rebates & Tax Relief",
    summary:
      "Homebuyer assistance, energy rebates, state scholarships, and property tax relief.",
    href: "/grants/categories/financial-assistance?level=state",
    cta: "Explore State",
  },
  {
    level: "County & City",
    scope: "Local Offices",
    title: "Local Waitlists, Utilities & Legal Aid",
    summary:
      "City utility discounts, housing authorities, senior centers, and free legal clinics.",
    href: "/grants/local-help",
    cta: "Explore Local",
  },
];

export default function GovernanceTrustSection() {
  return (
    <section
      id="gov-levels"
      aria-labelledby="gov-levels-heading"
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#ffffff] px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* Clean Single Header Row */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
              <BuildingIcon size={12} className="shrink-0" />
              <span>Federal, State &amp; Local</span>
            </div>
            <h2
              id="gov-levels-heading"
              className="mt-2 text-xl font-semibold tracking-tight text-[#1f140e] sm:text-2xl"
            >
              National, state, and local funding in one place.
            </h2>
          </div>

          <Link
            href="/grants/finder"
            className="inline-flex shrink-0 items-center gap-1.5 self-start text-xs font-semibold text-[#5c371d] hover:underline sm:self-auto sm:text-sm"
          >
            <span>Filter All Levels</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>

        {/* 3 Aligned Equal-Height Level Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {GOV_TIERS.map((tier) => (
            <Link
              key={tier.level}
              href={tier.href}
              className="group flex h-full min-w-0 flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-5 transition-colors hover:border-[#b3743c] hover:bg-[#ffffff]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#231710] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#e7ba8c]">
                    {tier.level}
                  </span>
                  <span className="text-xs font-medium text-[#764827]">
                    {tier.scope}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-semibold text-[#1f140e] group-hover:text-[#5c371d]">
                  {tier.title}
                </h3>

                <p className="mt-1.5 text-xs leading-relaxed text-[#594436] sm:text-[13px]">
                  {tier.summary}
                </p>
              </div>

              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d]">
                <span>{tier.cta}</span>
                <ArrowRightIcon
                  size={13}
                  className="transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          ))}
        </div>

        {/* Clean Single-Line Distinction Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] px-4 py-3 text-xs text-[#3f2d22]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircleIcon size={13} className="shrink-0 text-[#5c371d]" />
              <span>Ongoing programs &amp; limited deadlines separated</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircleIcon size={13} className="shrink-0 text-[#5c371d]" />
              <span>Repayable loans clearly labeled apart from grants</span>
            </span>
          </div>

          <Link
            href="/grants/local-help"
            className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
          >
            <span>Find Local Offices</span>
            <ArrowRightIcon size={12} />
          </Link>
        </div>
      </div>
    </section>
  );
}
