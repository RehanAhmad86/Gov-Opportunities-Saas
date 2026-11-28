import { ArrowRightIcon, CheckCircleIcon, LayersIcon } from "@/components/ui/Icons";
import HeroLiveConsole from "@/components/home/HeroLiveConsole";

const SCOPE_STATS = [
  { value: "Complete", label: "All Aid Covered" },
  { value: "Federal+", label: "All 50 States & Local" },
  { value: "Every Role", label: "Households to NGOs" },
  { value: "Direct", label: "Official Portals Only" },
];

export default function HeroSection() {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] text-[#fbf7f2]"
    >
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8 lg:py-11">
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-9">
          {/* Left Column: Compact & Complete-Coverage Copy (Zero Search Bar) */}
          <div className="min-w-0 lg:col-span-6">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
              <LayersIcon size={13} className="shrink-0" />
              <span className="truncate">
                Federal · All 50 States · County &amp; City
              </span>
            </div>

            <h1 className="mt-3.5 text-3xl font-semibold leading-tight tracking-tight text-[#fbf7f2] sm:text-4xl sm:leading-[1.12] lg:text-[42px]">
              We cover everything in public aid &amp; grants —{" "}
              <span className="italic font-normal text-[#e7ba8c]">
                organized in one place.
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Household relief, housing vouchers, healthcare, childcare, energy
              rebates, education, jobs, legal aid, small business R&amp;D, farms,
              seniors, veterans, and disaster support—structured with eligibility
              rules, checklists, and direct official links.
            </p>

            {/* Rounded Pill CTAs */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <a
                href="#categories"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#b3743c] px-6 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c]"
              >
                <span>Browse All Coverage</span>
                <ArrowRightIcon size={15} />
              </a>

              <a
                href="#category-inspector"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#6e4b31] bg-[#2f2016] px-6 py-2.5 text-sm font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c]"
              >
                <span>Inspect Subsections</span>
              </a>
            </div>

            {/* Trust Safeguards */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#decbb7]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={13} className="shrink-0 text-[#d1975e]" />
                <span>Official Government Links</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={13} className="shrink-0 text-[#d1975e]" />
                <span>Loans Labeled Separately</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={13} className="shrink-0 text-[#d1975e]" />
                <span>Zero Middleman Fees</span>
              </span>
            </div>

            {/* Compact Unclipped Scope Cards */}
            <dl className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#4c3525] pt-4 sm:grid-cols-4">
              {SCOPE_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3 py-2"
                >
                  <dt className="text-sm font-bold tracking-tight text-[#e7ba8c]">
                    {stat.value}
                  </dt>
                  <dd className="mt-0.5 text-[11px] leading-snug text-[#decbb7]">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Column: Compact Floating Animated Console */}
          <div className="min-w-0 lg:col-span-6">
            <HeroLiveConsole />
          </div>
        </div>
      </div>
    </section>
  );
}
