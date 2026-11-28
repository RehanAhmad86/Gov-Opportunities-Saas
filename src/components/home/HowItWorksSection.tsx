import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/Icons";

const STEPS = [
  {
    step: "01",
    title: "Select Your Category & Audience",
    desc: "Start with any of the 17 life, household, education, business, senior, or veteran categories tailored to your household or organization.",
  },
  {
    step: "02",
    title: "Review Eligibility & Income Rules",
    desc: "Inspect clear FPL %, tax-credit phaseouts, age rules, and statutory deadlines normalized across federal, state, and local sources.",
  },
  {
    step: "03",
    title: "Prepare Your Document Checklist",
    desc: "See exact supporting records required—IDs, W-2s, DD-214s, deeds, or SAM UEI—before visiting the official agency form.",
  },
  {
    step: "04",
    title: "Apply Directly on Official Portals",
    desc: "Click straight through to the verified government or local agency link. Zero broker fees, zero consultancy markups.",
  },
];

const PLANS = [
  {
    name: "Basic",
    price: "$9",
    tagline: "Core discovery across all 17 categories",
    recommended: false,
    features: [
      "Browse all 17 categories & 85+ subsections",
      "Basic eligibility rules & direct .gov links",
      "Saved opportunities starter limit",
    ],
  },
  {
    name: "Professional",
    price: "$29",
    tagline: "AI matching, comparisons & alerts",
    recommended: true,
    features: [
      "Everything in Basic + deep source links",
      "AI search, matching & missing-requirement tips",
      "Side-by-side Compare, Exports & Deadline Alerts",
    ],
  },
  {
    name: "Premium",
    price: "$49",
    tagline: "Deep multi-source AI research & monitoring",
    recommended: false,
    features: [
      "Everything in Professional + unlimited saves",
      "Cross-category discovery & AI research depth",
      "Custom monitoring & priority deadline alerts",
    ],
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 bg-[#faf6f0] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
    >
      <div className="mx-auto max-w-7xl space-y-16">
        {/* How It Works */}
        <div>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
              How Discovery Works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1f140e] sm:text-4xl">
              From fragmented agency pages to clear checklists in 4 steps.
            </h2>
          </div>

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
              >
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#b3743c]">
                  Step {item.step}
                </span>
                <h3 className="mt-2.5 text-base font-semibold text-[#1f140e]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#594436]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Transparent Plans Overview (All 17 Categories Open From Basic Upward) */}
        <div id="plans" className="scroll-mt-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
                Planned Membership Tiers
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1f140e] sm:text-3xl">
                Every category stays open. Plans unlock deeper AI &amp; tracking.
              </h2>
            </div>
            <a
              href="#categories"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#ffffff] px-4 py-2 text-sm font-semibold text-[#5c371d] transition-colors hover:border-[#b3743c] hover:text-[#3c291d]"
            >
              <span>Browse all coverage</span>
              <ArrowRightIcon size={15} />
            </a>
          </div>

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex h-full min-w-0 flex-col rounded-2xl border p-6 ${
                  plan.recommended
                    ? "border-[#5c371d] bg-[#2b1d14] text-[#fbf7f2] shadow-md"
                    : "border-[#e4d8c8] bg-[#ffffff] text-[#1f140e]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  {plan.recommended && (
                    <span className="rounded-full bg-[#b3743c] px-2.5 py-0.5 text-[11px] font-semibold text-[#ffffff]">
                      Recommended
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold tracking-tight">
                    {plan.price}
                  </span>
                  <span
                    className={`text-sm ${
                      plan.recommended ? "text-[#decbb7]" : "text-[#594436]"
                    }`}
                  >
                    / month
                  </span>
                </div>

                <p
                  className={`mt-2 text-sm ${
                    plan.recommended ? "text-[#decbb7]" : "text-[#594436]"
                  }`}
                >
                  {plan.tagline}
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-current/15 pt-5 text-sm">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircleIcon
                        size={15}
                        className={`mt-0.5 shrink-0 ${
                          plan.recommended ? "text-[#e7ba8c]" : "text-[#764827]"
                        }`}
                      />
                      <span className="min-w-0 break-words">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
