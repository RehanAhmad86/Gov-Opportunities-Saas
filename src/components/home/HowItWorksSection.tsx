import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  FileListIcon,
  LayersIcon,
} from "@/components/ui/Icons";

const STEPS = [
  {
    step: "1",
    tag: "Discover",
    title: "Pick Your Category",
    desc: "Choose any household, education, business, senior, veteran, or disaster track.",
    href: "/#categories",
    icon: LayersIcon,
  },
  {
    step: "2",
    tag: "Screen",
    title: "Check Rules & Calculators",
    desc: "Run income FPL thresholds, EITC, IRMAA, VA/ABLE, or county disaster lookups.",
    href: "/calculators",
    icon: CalculatorIcon,
  },
  {
    step: "3",
    tag: "Prepare",
    title: "Review Checklists",
    desc: "See required documents—IDs, income statements, or SAM UEI—before applying.",
    href: "/categories/housing-assistance",
    icon: FileListIcon,
  },
  {
    step: "4",
    tag: "Apply Direct",
    title: "Open Official Portals",
    desc: "Go straight to verified .gov links or local clinics with zero broker fees.",
    href: "/categories/other-government-community",
    icon: ExternalLinkIcon,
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
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#faf6f0] px-4 py-7 sm:px-6 sm:py-9 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Connected Stepper Rail + Compact Visual Checklist Card */}
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:p-6">
          <div className="grid grid-cols-1 items-center gap-4 border-b border-[#f0e7da] pb-4 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                How Discovery Works
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#1f140e] sm:text-2xl">
                From agency pages to ready checklists in 4 guided steps.
              </h2>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#594436] sm:text-sm">
                Screen income &amp; age eligibility rules, prepare required
                proof upfront, and apply straight on official government portals.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link
                  href="/calculators"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#231710] px-3.5 py-1.5 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c271a]"
                >
                  <span>Open Calculators Hub</span>
                  <ArrowRightIcon size={12} />
                </Link>
                <Link
                  href="/#categories"
                  className="text-xs font-semibold text-[#5c371d] hover:underline"
                >
                  Browse 17 Categories →
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#e4d8c8] bg-[#faf6f0] lg:col-span-4">
              <Image
                src="/images/citizen-discovery-checklist.jpg"
                alt="People reviewing verified government benefit cards and an organized document checklist on a laptop"
                width={1280}
                height={720}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>

          <div className="relative mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 md:gap-3">
            {/* Horizontal Connector Line on Desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-6 right-6 top-4 hidden h-[2px] bg-[#eadfce] md:block"
            />

            {STEPS.map((item) => {
              const IconComp = item.icon;
              return (
                <Link
                  key={item.step}
                  href={item.href}
                  className="group relative flex items-start gap-3.5 rounded-xl p-2 transition-colors hover:bg-[#faf6f0] md:block md:p-2.5"
                >
                  <div className="relative z-10 flex items-center gap-2">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-[#ffffff] bg-[#5c371d] font-mono text-xs font-bold text-[#ffffff] shadow-xs transition-transform duration-150 group-hover:scale-105 group-hover:bg-[#b3743c]">
                      {item.step}
                    </span>
                    <span className="hidden items-center gap-1 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#764827] md:inline-flex">
                      <IconComp size={11} />
                      <span>{item.tag}</span>
                    </span>
                  </div>

                  <div className="min-w-0 md:mt-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#1f140e] group-hover:text-[#5c371d] sm:text-base">
                      <span>{item.title}</span>
                      <ArrowRightIcon
                        size={13}
                        className="shrink-0 text-[#b3743c] opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                      />
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                      {item.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Transparent Plans Overview (All 17 Categories Open From Basic Upward — Untouched) */}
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

          <div className="mt-6 grid auto-rows-fr grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex h-full min-w-0 flex-col rounded-2xl border p-5 sm:p-6 ${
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

                <ul className="mt-5 flex-1 space-y-2.5 border-t border-current/15 pt-5 text-sm">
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

                <div className="mt-6 pt-2">
                  <Link
                    href={`/pricing?plan=${plan.name.toLowerCase()}`}
                    className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      plan.recommended
                        ? "bg-[#b3743c] text-[#ffffff] hover:bg-[#9c612e]"
                        : "border border-[#d6c5af] bg-[#faf6f0] text-[#3f2d22] hover:border-[#b3743c]"
                    }`}
                  >
                    <span>Explore {plan.name}</span>
                    <ArrowRightIcon size={13} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
