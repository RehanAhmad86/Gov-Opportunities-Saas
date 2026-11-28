import { BuildingIcon, CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/Icons";

const GOV_LEVELS = [
  {
    badge: "Level 1 · Federal",
    title: "Federal Agencies & Statutory Rules",
    desc: "Direct sync from official federal portals: Grants.gov, SAM.gov API, OpenFEMA, USDA, HUD, HHS/CMS, VA Lighthouse, IRS, DOL CareerOneStop, and NREL AFDC.",
  },
  {
    badge: "Level 2 · State (50 + DC)",
    title: "All 50 State Portals & Budgets",
    desc: "State housing finance agencies, Medicaid/CHIP plans, DSIRE solar/rebate trackers, state scholarships, SSBCI small-business funds, and 50-state tax relief databases.",
  },
  {
    badge: "Level 3 · County & City",
    title: "Municipalities, Utilities & Local Access",
    desc: "Local utility rebates, county tax assessors, Area Agencies on Aging, Public Housing Authority waitlists, Legal Aid clinics, and municipal Socrata open-data feeds.",
  },
];

const THREE_ENTITIES = [
  {
    label: "1. Ongoing Programme",
    status: "Ongoing",
    detail:
      "Continuously operating entitlements and frameworks like SNAP, Medicaid, Section 8, VA Compensation, or FCC Lifeline.",
  },
  {
    label: "2. Time-Bound Opportunity",
    status: "Open · Upcoming · Closed",
    detail:
      "Specific funding calls, NOFOs, rebate windows, or tax-year credits with strict opening and closing deadlines.",
  },
  {
    label: "3. Local Service Provider",
    status: "Open · Local Waitlist Closed",
    detail:
      "The local Housing Authority, Food Bank, Clinic, or VSO administering access—tracked separately when local waitlists close.",
  },
];

export default function GovernanceTrustSection() {
  return (
    <section
      id="gov-levels"
      className="scroll-mt-20 border-b border-[#e4d8c8] bg-[#ffffff] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
    >
      <div className="mx-auto max-w-7xl space-y-12">
        {/* Part 1: 3-Level Government Coverage */}
        <div>
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#5c371d]">
              <BuildingIcon size={14} className="shrink-0" />
              <span>Full USA Rollout Depth</span>
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#1f140e] sm:text-4xl">
              Built across Federal, State &amp; County/City tiers.
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#594436]">
              Assistance doesn&apos;t stop in Washington—many of the largest tax
              exemptions, rebates, and housing vouchers happen at state, county,
              city, or utility levels.
            </p>
          </div>

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-3">
            {GOV_LEVELS.map((lvl) => (
              <div
                key={lvl.badge}
                className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-6"
              >
                <span className="inline-flex w-fit rounded-md bg-[#5c371d] px-2.5 py-1 text-xs font-semibold text-[#ffffff]">
                  {lvl.badge}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-[#1f140e]">
                  {lvl.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#594436]">
                  {lvl.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Part 2: Three-Entity Data Integrity & Source Separation */}
        <div className="rounded-2xl border border-[#d6c5af] bg-[#f3ece2] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#dfd0bc] pb-6 lg:flex-row lg:items-end">
            <div className="min-w-0 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5c371d]">
                <ShieldCheckIcon size={15} className="shrink-0" />
                <span>Data Accuracy Standard</span>
              </div>
              <h3 className="mt-2 text-xl font-semibold text-[#1f140e] sm:text-2xl">
                Three-Entity Separation &amp; Clear Source Classification
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#594436]">
                Every record separates the ongoing rulebook, time-bound funding
                cycles, and local waitlist reality—and labels non-government
                programs clearly.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-md border border-[#5c371d] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#5c371d]">
                Official Government
              </span>
              <span className="rounded-md border border-[#764827] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#764827]">
                Nonprofit / Community (211)
              </span>
              <span className="rounded-md border border-[#b3743c] bg-[#fff8ef] px-2.5 py-1 text-xs font-semibold text-[#7c4616]">
                Loan Labeled Separately
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {THREE_ENTITIES.map((ent) => (
              <div
                key={ent.label}
                className="min-w-0 rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#1f140e]">
                    {ent.label}
                  </span>
                  <span className="rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                    {ent.status}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#594436]">
                  {ent.detail}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#764827]">
                  <CheckCircleIcon size={13} className="shrink-0" />
                  <span>Tracked independently with verified dates</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
