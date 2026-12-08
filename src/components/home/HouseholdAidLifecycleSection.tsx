"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalculatorIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileListIcon,
  LayersIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

interface LifecycleStage {
  step: string;
  shortLabel: string;
  timing: string;
  title: string;
  summary: string;
  pitfall: string;
  impactStat: string;
  ctaLabel: string;
  ctaHref: string;
  icon: typeof CalculatorIcon;
  // Angle in degrees starting from top (-90 deg)
  angleDeg: number;
}

const HOUSEHOLD_STAGES: LifecycleStage[] = [
  {
    step: "01",
    shortLabel: "Check Fit",
    timing: "Quick Check",
    title: "Check Income & Household Rules First",
    summary:
      "See which programs fit your household size, age, or veteran status before spending hours on paperwork.",
    pitfall:
      "Many families skip free tax credits and food aid assuming they earn slightly too much.",
    impactStat: "Takes less than 2 minutes with built-in calculators",
    ctaLabel: "Try Eligibility Calculators",
    ctaHref: "/grants/calculators?tool=fpl",
    icon: CalculatorIcon,
    angleDeg: -90,
  },
  {
    step: "02",
    shortLabel: "Combine Aid",
    timing: "National + Local",
    title: "Stack National, State & Local Support",
    summary:
      "Pair federal assistance with your state's utility credits, housing down-payment help, and local relief.",
    pitfall:
      "Checking only national websites means missing extra grants funded by your own state or city.",
    impactStat: "Covers all 50 states, DC & local programs",
    ctaLabel: "Open Grant Matcher",
    ctaHref: "/grants/finder",
    icon: LayersIcon,
    angleDeg: -30,
  },
  {
    step: "03",
    shortLabel: "Check Openings",
    timing: "Save Time",
    title: "See Open Waitlists & Active Relief",
    summary:
      "Know which local housing offices and disaster relief funds are open right now before gathering forms.",
    pitfall:
      "Applying to closed city waitlists wastes weeks when nearby county programs are still open.",
    impactStat: "Updated local offices & active disaster alerts",
    ctaLabel: "Check Local Openings",
    ctaHref: "/grants/calculators?tool=disaster",
    icon: MapPinIcon,
    angleDeg: 30,
  },
  {
    step: "04",
    shortLabel: "Prep Paperwork",
    timing: "Ready Checklists",
    title: "Gather Required Documents Early",
    summary:
      "See the exact papers you need—like ID, recent pay stubs, or a utility bill—before starting online forms.",
    pitfall:
      "Missing one proof document is the top reason applications get delayed or returned.",
    impactStat: "Clear document checklist included per grant",
    ctaLabel: "Preview Aid Categories",
    ctaHref: "/grants/categories/financial-assistance",
    icon: FileListIcon,
    angleDeg: 90,
  },
  {
    step: "05",
    shortLabel: "Apply Direct",
    timing: "$0 Extra Fees",
    title: "Apply Straight on Official Websites",
    summary:
      "Go directly to trusted government or verified program portals—with repayable loans labeled clearly apart from grants.",
    pitfall:
      "Third-party paid services often charge steep fees for applications that are free to file directly.",
    impactStat: "Direct official portals with zero broker markup",
    ctaLabel: "Find Local Help Offices",
    ctaHref: "/grants/local-help",
    icon: ExternalLinkIcon,
    angleDeg: 150,
  },
  {
    step: "06",
    shortLabel: "Stay Covered",
    timing: "Renewal Alerts",
    title: "Never Miss Renewals or Deadlines",
    summary:
      "Keep track of application close dates and annual renewals so your household benefits never lapse.",
    pitfall:
      "Missed renewal mail or forgotten deadlines can pause active support even when you still qualify.",
    impactStat: "Deadline reminders & Grant Pipeline tracking",
    ctaLabel: "See Deadline Alerts",
    ctaHref: "/grants/alerts",
    icon: ShieldCheckIcon,
    angleDeg: 210,
  },
];

export default function HouseholdAidLifecycleSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HOUSEHOLD_STAGES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const active = HOUSEHOLD_STAGES[activeIdx];
  const ActiveIcon = active.icon;

  return (
    <section
      id="aid-lifecycle"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#f3ece2] px-4 py-7 sm:px-6 sm:py-9 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* Aligned Section Header */}
        <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
          <div className="min-w-0 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#ffffff] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
              <ShieldCheckIcon size={12} className="shrink-0" />
              <span>Continuous Aid &amp; Grant Lifecycle</span>
            </div>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#1f140e] sm:text-2xl">
              How families find aid — and keep it.
            </h2>
          </div>

          <p className="text-xs font-medium text-[#594436] sm:text-sm">
            Pick a step ({paused ? "Paused" : "Auto-rotating"})
          </p>
        </div>

        {/* Interactive Circular Wheel (Left) + Action Breakdown Card (Right) */}
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left 6 Cols: Circular Orbital Hub */}
          <div className="lg:col-span-6">
            {/* Desktop Circular Wheel (md+) */}
            <div className="relative mx-auto hidden h-[412px] w-[440px] max-w-full items-center justify-center md:flex lg:scale-[0.94] xl:scale-100">
              {/* Outer Static Ring + Slow Dashed Orbital Ring */}
              <div
                aria-hidden="true"
                className={`absolute left-1/2 top-1/2 h-[304px] w-[304px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#cbb8a0] motion-reduce:animate-none ${
                  paused ? "" : "animate-[spin_36s_linear_infinite]"
                }`}
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[276px] w-[276px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#e4d8c8] bg-[#ffffff]/60"
              />

              {/* Centered Circular Illustration Hub */}
              <div className="relative z-10 h-[204px] w-[204px] overflow-hidden rounded-full border-4 border-[#ffffff] bg-[#231710] shadow-xl">
                <Image
                  src="/images/household-aid-cycle.jpg"
                  alt="Circular household public aid cycle connecting housing, food, healthcare, solar energy, and verified checklists"
                  width={1024}
                  height={1024}
                  className="h-full w-full object-cover"
                />
              </div>

              {/* 6 Interactive Circular Stage Nodes */}
              {HOUSEHOLD_STAGES.map((stage, idx) => {
                const rad = (stage.angleDeg * Math.PI) / 180;
                // Orbit radius 144px from center (220, 206) inside 440x412 so pills never clip
                const x = Math.round(220 + 144 * Math.cos(rad));
                const y = Math.round(206 + 144 * Math.sin(rad));
                const isSelected = idx === activeIdx;
                const IconComp = stage.icon;

                return (
                  <button
                    key={stage.step}
                    type="button"
                    onClick={() => {
                      setPaused(true);
                      setActiveIdx(idx);
                    }}
                    style={{ left: `${x}px`, top: `${y}px` }}
                    className={`absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm transition-all duration-200 ${
                      isSelected
                        ? "scale-105 border-[#231710] bg-[#231710] text-[#fbf7f2] ring-4 ring-[#b3743c]/25"
                        : "border-[#d6c5af] bg-[#ffffff] text-[#3f2d22] hover:border-[#b3743c] hover:bg-[#faf6f0]"
                    }`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                        isSelected
                          ? "bg-[#b3743c] text-[#ffffff]"
                          : "bg-[#f3ece2] text-[#5c371d]"
                      }`}
                    >
                      <IconComp size={11} />
                    </span>
                    <span className="whitespace-nowrap">{stage.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Mobile Hub & Swipeable Stage Pills (< md) */}
            <div className="space-y-3 md:hidden">
              <div className="mx-auto h-40 w-40 overflow-hidden rounded-full border-4 border-[#ffffff] bg-[#231710] shadow-md">
                <Image
                  src="/images/household-aid-cycle.jpg"
                  alt="Circular household public aid cycle"
                  width={1024}
                  height={1024}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {HOUSEHOLD_STAGES.map((stage, idx) => {
                  const isSelected = idx === activeIdx;
                  return (
                    <button
                      key={stage.step}
                      type="button"
                      onClick={() => {
                        setPaused(true);
                        setActiveIdx(idx);
                      }}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "border-[#231710] bg-[#231710] text-[#fbf7f2]"
                          : "border-[#d6c5af] bg-[#ffffff] text-[#3f2d22]"
                      }`}
                    >
                      {stage.step}. {stage.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 6 Cols: Active Stage Detail & Direct Tool CTA */}
          <div className="lg:col-span-6">
            <div
              key={active.step}
              className="anim-fade-up flex flex-col justify-between rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 shadow-sm sm:p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#231710] text-[#e7ba8c]">
                      <ActiveIcon size={16} />
                    </span>
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#764827]">
                      Stage {active.step} of 06
                    </span>
                  </div>
                  <span className="rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                    {active.timing}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold leading-snug text-[#1f140e] sm:text-xl">
                  {active.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#594436] sm:text-sm">
                  {active.summary}
                </p>

                <div className="mt-3.5 rounded-xl border border-amber-300/80 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                    <AlertCircleIcon size={13} className="shrink-0" />
                    <span>Common Mistake to Avoid</span>
                  </div>
                  <p className="mt-1">{active.pitfall}</p>
                </div>

                <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3.5 py-2 text-xs font-medium text-[#3f2d22]">
                  <CheckCircleIcon size={14} className="shrink-0 text-emerald-700" />
                  <span>{active.impactStat}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e7da] pt-4">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous stage"
                    onClick={() => {
                      setPaused(true);
                      setActiveIdx(
                        (prev) =>
                          (prev - 1 + HOUSEHOLD_STAGES.length) %
                          HOUSEHOLD_STAGES.length
                      );
                    }}
                    className="grid h-8 w-8 place-items-center rounded-full border border-[#d6c5af] bg-[#faf6f0] text-[#3f2d22] transition-colors hover:bg-[#f3ece2]"
                  >
                    <ChevronLeftIcon size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next stage"
                    onClick={() => {
                      setPaused(true);
                      setActiveIdx((prev) => (prev + 1) % HOUSEHOLD_STAGES.length);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-full border border-[#d6c5af] bg-[#faf6f0] text-[#3f2d22] transition-colors hover:bg-[#f3ece2]"
                  >
                    <ChevronRightIcon size={14} />
                  </button>
                </div>

                <Link
                  href={active.ctaHref}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#9c612e] sm:w-auto"
                >
                  <span>{active.ctaLabel}</span>
                  <ArrowRightIcon size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
