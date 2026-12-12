import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalculatorIcon,
  ExternalLinkIcon,
  FileListIcon,
  LayersIcon,
} from "@/components/ui/Icons";

const STEPS = [
  {
    step: "1",
    tag: "Browse",
    title: "Choose a Category",
    desc: "Pick food, housing, tuition, small business, senior, or relief aid.",
    href: "/#categories",
    icon: LayersIcon,
  },
  {
    step: "2",
    tag: "Check",
    title: "Run Quick Calculators",
    desc: "See if your household income or state rules qualify right away.",
    href: "/grants/calculators",
    icon: CalculatorIcon,
  },
  {
    step: "3",
    tag: "Prepare",
    title: "Get Your Checklist",
    desc: "Know which IDs and income documents to gather before applying.",
    href: "/grants/categories/housing-assistance",
    icon: FileListIcon,
  },
  {
    step: "4",
    tag: "Apply",
    title: "Use Official Portals",
    desc: "Open verified official sites directly with zero extra fees.",
    href: "/grants/pricing",
    icon: ExternalLinkIcon,
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#faf6f0] px-4 py-7 sm:px-6 sm:py-9 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:p-6">
          <div className="grid grid-cols-1 items-center gap-4 border-b border-[#f0e7da] pb-4 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                How Grab Grant Works
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#1f140e] sm:text-2xl">
                Find US grants and aid in 4 easy steps.
              </h2>
              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#594436] sm:text-sm">
                Check if you qualify fast, gather the right documents early, and apply directly on official websites.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link
                  href="/grants/pricing"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#231710] px-4 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c271a]"
                >
                  <span>View Membership Plans</span>
                  <ArrowRightIcon size={12} />
                </Link>
                <Link
                  href="/grants/calculators"
                  className="text-xs font-semibold text-[#5c371d] hover:underline"
                >
                  Try Free Calculators →
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#e4d8c8] bg-[#faf6f0] lg:col-span-4">
              <Image
                src="/images/citizen-discovery-checklist.jpg"
                alt="People reviewing verified government benefit cards and an organized document checklist on a laptop"
                width={1280}
                height={720}
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>

          <div className="relative mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 md:gap-3">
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
      </div>
    </section>
  );
}
