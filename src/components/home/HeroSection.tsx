import Link from "next/link";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CheckCircleIcon,
  LayersIcon,
  LifeBuoyIcon,
  MedalStarIcon,
  SeniorClockIcon,
} from "@/components/ui/Icons";
import HeroLiveConsole from "@/components/home/HeroLiveConsole";

const QUICK_TOOL_LINKS = [
  {
    title: "FPL Calculator",
    sub: "Income & SNAP check",
    href: "/grants/calculators?tool=fpl",
    icon: CalculatorIcon,
  },
  {
    title: "2026 EITC Credit",
    sub: "Up to $8,231 IRS est.",
    href: "/grants/calculators?tool=eitc",
    icon: SeniorClockIcon,
  },
  {
    title: "VA & ABLE Screener",
    sub: "GI Bill & <46 rules",
    href: "/grants/calculators?tool=disability",
    icon: MedalStarIcon,
  },
  {
    title: "Disaster & 211 Lookup",
    sub: "OpenFEMA & recalls",
    href: "/grants/calculators?tool=disaster",
    icon: LifeBuoyIcon,
  },
];

export default function HeroSection() {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] text-[#fbf7f2]"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column */}
          <div className="anim-fade-up min-w-0 lg:col-span-6">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#e7ba8c] sm:text-[11px]">
              <LayersIcon size={12} className="shrink-0" />
              <span className="truncate">
                Federal · All 50 States · County &amp; City
              </span>
            </div>

            <h1 className="mt-3 text-[1.65rem] font-semibold leading-[1.18] tracking-tight text-[#fbf7f2] sm:text-4xl sm:leading-[1.12] lg:text-[42px]">
              Public aid, grants &amp; rebates —{" "}
              <span className="italic font-normal text-[#e7ba8c]">
                verified in one place.
              </span>
            </h1>

            <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-[#decbb7] sm:text-sm md:text-base">
              Find grants, household assistance, and rebates across all 50 states
              with simple rules, checklists, and official portals — zero middleman
              fees.
            </p>

            {/* Clickable Pill CTAs */}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
              <Link
                href="/grants/finder"
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#9c612e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c] sm:min-h-[42px] sm:px-6 sm:text-sm"
              >
                <span>Run Aid Matcher</span>
                <ArrowRightIcon size={15} />
              </Link>

              <Link
                href="/grants/calculators"
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-[#6e4b31] bg-[#2f2016] px-5 py-2 text-xs font-semibold text-[#fbf7f2] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#3c291d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c] sm:min-h-[42px] sm:px-6 sm:text-sm"
              >
                <CalculatorIcon size={14} />
                <span>Open Calculators Hub</span>
              </Link>

              <a
                href="#categories"
                className="inline-flex items-center justify-center gap-1 px-2 py-1 text-xs font-medium text-[#e7ba8c] underline-offset-4 hover:underline sm:text-sm"
              >
                <span>Or browse all categories</span>
                <ArrowRightIcon size={13} />
              </a>
            </div>

            {/* Trust Safeguards */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-medium text-[#decbb7] sm:text-xs">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={12} className="shrink-0 text-[#d1975e]" />
                <span>Official Government Links</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={12} className="shrink-0 text-[#d1975e]" />
                <span>Loans Labeled Separately</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={12} className="shrink-0 text-[#d1975e]" />
                <span>Zero Middleman Fees</span>
              </span>
            </div>

            {/* Actionable Interactive Tool Shortcuts */}
            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#4c3525] pt-3.5 min-[400px]:grid-cols-2 sm:grid-cols-4">
              {QUICK_TOOL_LINKS.map((tool) => {
                const IconComp = tool.icon;
                return (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    className="group min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3 py-2 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#b3743c] hover:bg-[#332217]"
                  >
                    <span className="flex items-center justify-between gap-1 text-xs font-semibold text-[#e7ba8c]">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <IconComp size={12} className="shrink-0 text-[#d1975e]" />
                        <span className="truncate">{tool.title}</span>
                      </span>
                      <ArrowRightIcon
                        size={11}
                        className="shrink-0 opacity-75 transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-[#decbb7]">
                      {tool.sub}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right Column */}
          <div className="anim-fade-up anim-delay-1 min-w-0 lg:col-span-6">
            <HeroLiveConsole />
          </div>
        </div>
      </div>
    </section>
  );
}
