"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckCircleIcon,
  LayersIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

const GOV_TIERS = [
  {
    level: "Federal",
    badge: "Tier 01 · Nationwide",
    title: "Federal Agencies & Statutory Programs",
    summary:
      "Live data synced from Grants.gov, SAM.gov, OpenFEMA, USDA, HUD, HHS/CMS, VA, IRS, and DOL.",
    tags: ["Grants.gov", "SAM.gov", "OpenFEMA", "USAspending"],
    href: "/categories/financial-assistance?level=federal",
  },
  {
    level: "State (50 + DC)",
    badge: "Tier 02 · State Budgets",
    title: "All 50 State Portals, Housing & Tax Relief",
    summary:
      "State housing finance, Medicaid/CHIP, DSIRE clean-energy rebates, scholarships & vet property exemptions.",
    tags: ["All 50 States + DC", "DSIRE", "State Agencies"],
    href: "/categories/financial-assistance?level=state",
  },
  {
    level: "County & City",
    badge: "Tier 03 · Hyper-Local",
    title: "Municipalities, PHAs, Utilities & Clinics",
    summary:
      "Local utility rebates, county tax freezes, Area Agencies on Aging, PHA waitlists & Legal Aid offices.",
    tags: ["City 311", "Utility Rebates", "Local Waitlists"],
    href: "/categories/housing-assistance?level=county",
  },
];

const ENTITY_MODES = [
  {
    id: "programme",
    label: "Ongoing Programme",
    badge: "Always Operating",
    title: "Federal & State Entitlement Rulebooks",
    desc: "Permanent safety nets such as SNAP, Medicaid, Section 8 rules, Social Security, VA Compensation, and FCC Lifeline—with income thresholds and annual COLA/FPL caps.",
    checks: [
      "Income thresholds (FPL / MAGI / AMI)",
      "Official .gov portal & helpline numbers",
    ],
    href: "/categories/financial-assistance?entityType=programme",
    cta: "Browse Ongoing Programmes",
  },
  {
    id: "opportunity",
    label: "Time-Bound Opportunity",
    badge: "Open · Closed Tracked",
    title: "Competitive NOFOs, Windows & Disaster Grants",
    desc: "Specific funding rounds like FEMA disaster declarations, state clean-vehicle rebates, Alaska PFD windows, and SBIR/STTR calls tracked with exact dates.",
    checks: [
      "Loans (SBA / Student) labeled distinctly from grants",
      "Expired historical programs archived cleanly",
    ],
    href: "/categories/business-grants-and-funding?entityType=opportunity",
    cta: "Browse Open Windows",
  },
  {
    id: "provider",
    label: "Local Service Provider",
    badge: "Local Waitlist Status",
    title: "PHAs, Food Banks, VSOs & Free Legal Clinics",
    desc: "Local delivery agencies are tracked independently—so even when a federal voucher rule stays open, you see whether your city waitlist is open.",
    checks: [
      "Nonprofit 211 & Feeding America labeled separately",
      "Direct phone numbers & county office lookups",
    ],
    href: "/categories/financial-assistance?tab=providers",
    cta: "Find Local Providers",
  },
] as const;

export default function GovernanceTrustSection() {
  const [selectedEntityId, setSelectedEntityId] =
    useState<(typeof ENTITY_MODES)[number]["id"]>("programme");

  const activeEntity =
    ENTITY_MODES.find((e) => e.id === selectedEntityId) ?? ENTITY_MODES[0];

  return (
    <section
      id="gov-levels"
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#ffffff] px-4 py-7 sm:px-6 sm:py-9 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left 5 Cols: Compact Interactive Dark Trust Console */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] p-5 text-[#fbf7f2] lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#332217] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                <ShieldCheckIcon size={12} className="shrink-0" />
                <span>Data Verification Standard</span>
              </div>

              <h2 className="mt-2.5 text-xl font-semibold leading-snug text-[#fbf7f2] sm:text-2xl">
                Rules, funding windows &amp; local offices separated cleanly.
              </h2>

              <p className="mt-1.5 text-xs leading-relaxed text-[#decbb7] sm:text-[13px]">
                Inspect how every record separates statutory law from deadlines
                and local provider waitlists:
              </p>

              {/* Interactive Entity Mode Switcher */}
              <div
                role="tablist"
                aria-label="Entity separation modes"
                className="no-scrollbar mt-3.5 flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap"
              >
                {ENTITY_MODES.map((mode) => {
                  const active = mode.id === activeEntity.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedEntityId(mode.id)}
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-all duration-150 ${
                        active
                          ? "bg-[#b3743c] text-[#ffffff] shadow-sm"
                          : "border border-[#5c3e2a] bg-[#291b12] text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              {/* Active Entity Detail Card */}
              <div
                key={activeEntity.id}
                className="anim-fade-up mt-3 rounded-xl border border-[#4c3525] bg-[#1e140e]/85 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                    {activeEntity.label}
                  </span>
                  <span className="rounded-full border border-[#5c3e2a] bg-[#2f2016] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#decbb7]">
                    {activeEntity.badge}
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-semibold text-[#fbf7f2] sm:text-base">
                  {activeEntity.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#decbb7]">
                  {activeEntity.desc}
                </p>

                <ul className="mt-3 space-y-1.5 border-t border-[#3c291d] pt-2.5">
                  {activeEntity.checks.map((chk) => (
                    <li
                      key={chk}
                      className="flex items-center gap-2 text-xs text-[#fbf7f2]"
                    >
                      <CheckCircleIcon
                        size={13}
                        className="shrink-0 text-[#86b888]"
                      />
                      <span>{chk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#4c3525] pt-3.5">
              <span className="text-[11px] text-[#decbb7]">
                Official .gov · 211 Nonprofit · Loans Tagged
              </span>
              <Link
                href={activeEntity.href}
                className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] sm:w-auto sm:py-1.5"
              >
                <span>{activeEntity.cta}</span>
                <ArrowRightIcon size={13} />
              </Link>
            </div>
          </div>

          {/* Right 7 Cols: Civic Coverage Image Header + 3-Level Vertical Tier Stack */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:grid-cols-12">
              <div className="min-w-0 sm:col-span-7">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d8c8] bg-[#ffffff] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
                  <BuildingIcon size={11} className="shrink-0" />
                  <span>3-Level Government Coverage</span>
                </div>
                <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-[#1f140e] sm:text-xl">
                  Federal, 50-State &amp; City layers working together.
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                  Click any tier below to filter Federal, State, or County/City
                  assistance directly.
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#4c3525] bg-[#231710] sm:col-span-5">
                <Image
                  src="/images/civic-coverage-tiers.jpg"
                  alt="Federal Capitol connected with verified pathways to State agencies and local community homes, clinics, and libraries"
                  width={1280}
                  height={720}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            </div>

            {/* Connected Tier List with Left Spine */}
            <div className="relative space-y-2.5 pl-7 before:absolute before:bottom-4 before:left-[7px] before:top-4 before:w-[2px] before:bg-[#e4d8c8] sm:pl-8">
              {GOV_TIERS.map((tier, idx) => (
                <Link
                  key={tier.level}
                  href={tier.href}
                  className="group relative block rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#b3743c] hover:bg-[#ffffff] hover:shadow-xs"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[28px] top-4 grid h-4 w-4 place-items-center rounded-full border-2 border-[#ffffff] sm:-left-[32px] ${
                      idx === 0
                        ? "bg-[#5c371d]"
                        : idx === 1
                          ? "bg-[#764827]"
                          : "bg-[#b3743c]"
                    }`}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#231710] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e7ba8c]">
                        {tier.level}
                      </span>
                      <span className="text-[11px] font-medium text-[#764827]">
                        {tier.badge}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d]">
                      <span>Filter tier</span>
                      <ArrowRightIcon
                        size={12}
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-sm font-semibold text-[#1f140e] group-hover:text-[#5c371d]">
                    {tier.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#594436]">
                    {tier.summary}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {tier.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-md border border-[#e4d8c8] bg-[#ffffff] px-2 py-0.5 text-[10px] font-medium text-[#3f2d22]"
                      >
                        <LayersIcon size={10} className="text-[#b3743c]" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
