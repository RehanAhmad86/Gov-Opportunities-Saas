"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRightIcon,
  BriefcaseIcon,
  CalculatorIcon,
  CarPlugIcon,
  CategoryIcon,
  ChevronRightIcon,
  CloseIcon,
  CompassIcon,
  GraduationCapIcon,
  HomeIcon,
  LayersIcon,
  LifeBuoyIcon,
  MedalStarIcon,
  MenuIcon,
  SeniorClockIcon,
  StorefrontIcon,
  UsersFamilyIcon,
} from "@/components/ui/Icons";

type DesktopMenuKey = "categories" | "calculators" | "use-cases" | null;

const ALL_CATEGORY_LINKS = [
  { label: "Financial Assistance", href: "/categories/financial-assistance" },
  { label: "Housing & Shelter", href: "/categories/housing-assistance" },
  { label: "Healthcare & Medical", href: "/categories/healthcare-and-medical-support" },
  { label: "Childcare & Family", href: "/categories/childcare-and-family-support" },
  { label: "Energy & Utilities", href: "/categories/energy-and-utility-assistance" },
  { label: "EV & Transportation", href: "/categories/ev-and-transportation-incentives" },
  { label: "Education & Scholarships", href: "/categories/education-and-scholarships" },
  { label: "Training & Skills", href: "/categories/free-training-and-skill-dev" },
  { label: "Legal Aid", href: "/categories/legal-assistance" },
  { label: "Business Grants", href: "/categories/business-grants-and-funding" },
  { label: "Nonprofit & NGOs", href: "/categories/nonprofit-and-ngo-funding" },
  { label: "Employment & UI", href: "/categories/employment-and-unemployment" },
  { label: "Agriculture & Rural", href: "/categories/agriculture-and-rural-dev" },
  { label: "Environment & Climate", href: "/categories/environment-and-sustainability" },
  { label: "Seniors & Retirement", href: "/categories/senior-citizens-and-retirement" },
  { label: "Disability & Veterans", href: "/categories/disability-and-veterans-support" },
  { label: "Disaster, 211 & Community", href: "/categories/other-government-community" },
];

const CALCULATOR_TOOLS = [
  {
    title: "Household FPL & Benefit Calculator",
    subtitle: "Check 2026 poverty thresholds for SNAP, Medicaid, WIC & LIHEAP",
    href: "/categories/financial-assistance?tab=calculator",
    icon: CalculatorIcon,
  },
  {
    title: "Senior Benefit & $6,000 OBBBA Check",
    subtitle: "Estimate Social Security COLA, Medicare Part B & property tax relief",
    href: "/categories/senior-citizens-and-retirement",
    icon: SeniorClockIcon,
  },
  {
    title: "Disability ABLE (<46), SGA & GI Bill Screener",
    subtitle: "Verify 2027 SGA limits, VA rating unlocks & approved GIDS schools",
    href: "/categories/disability-and-veterans-support",
    icon: MedalStarIcon,
  },
  {
    title: "College Cost & Aid Scorecard Lookup",
    subtitle: "Compare net price, Pell Grant eligibility & tuition-free options",
    href: "/categories/education-and-scholarships",
    icon: GraduationCapIcon,
  },
  {
    title: "EV Charger & Utility Rebate Finder",
    subtitle: "Check charging incentives & state utility assistance by ZIP/state",
    href: "/categories/ev-and-transportation-incentives",
    icon: CarPlugIcon,
  },
  {
    title: "FEMA Disaster & CPSC Recall Lookup",
    subtitle: "Search OpenFEMA county IA declarations, safety recalls & unclaimed money",
    href: "/categories/other-government-community",
    icon: LifeBuoyIcon,
  },
];

const USE_CASES = [
  {
    title: "Families & Everyday Households",
    subtitle: "Food aid, cash support, childcare subsidies & utility bills",
    href: "/categories/financial-assistance",
    icon: UsersFamilyIcon,
  },
  {
    title: "Renters & First-Time Buyers",
    subtitle: "Section 8 PHAs, emergency rental aid & homebuyer grants",
    href: "/categories/housing-assistance",
    icon: HomeIcon,
  },
  {
    title: "Students & Career Switchers",
    subtitle: "Scholarships, Pell grants, free job training & UI benefits",
    href: "/categories/education-and-scholarships",
    icon: BriefcaseIcon,
  },
  {
    title: "Retirees & Aging Parents",
    subtitle: "Social Security, Medicare savings, meals & senior property relief",
    href: "/categories/senior-citizens-and-retirement",
    icon: SeniorClockIcon,
  },
  {
    title: "Veterans & People with Disabilities",
    subtitle: "SSDI/SSI, VA compensation, SAH housing & accredited free VSOs",
    href: "/categories/disability-and-veterans-support",
    icon: MedalStarIcon,
  },
  {
    title: "Small Businesses & Nonprofits",
    subtitle: "SBIR/STTR R&D, federal NOFOs, 501(c)(3) & rural/farm grants",
    href: "/categories/business-grants-and-funding",
    icon: StorefrontIcon,
  },
  {
    title: "Disaster Relief & Emergency 211",
    subtitle: "FEMA IHP grants, emergency food banks, Lifeline & consumer aid",
    href: "/categories/other-government-community",
    icon: LifeBuoyIcon,
  },
];

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<DesktopMenuKey>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setOpenMenu(null);
      }
    };
    const onMouseDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

  const toggleMenu = (key: Exclude<DesktopMenuKey, null>) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#4c3525] bg-[#231710]/95 text-[#fbf7f2] backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link
          href="/"
          className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-full py-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e]"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#6e4b31] bg-[#3c291d] text-[#e7ba8c]">
            <CompassIcon size={17} />
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="truncate text-sm font-bold tracking-tight text-[#fbf7f2] sm:text-base">
              FindGovAid
            </span>
            <span className="hidden truncate text-[10.5px] font-medium tracking-wide text-[#decbb7] sm:block">
              US Public Aid &amp; Grant Directory
            </span>
          </span>
        </Link>

        {/* Focused Desktop Navigation */}
        <nav
          ref={navRef}
          aria-label="Primary"
          className="hidden items-center gap-1.5 lg:flex"
        >
          {/* Categories Mega-Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("categories")}
              aria-expanded={openMenu === "categories"}
              aria-haspopup="true"
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] ${
                openMenu === "categories"
                  ? "bg-[#3c291d] text-[#fbf7f2]"
                  : "border border-[#563d2b] bg-[#2f2016] text-[#e7ba8c] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              }`}
            >
              <LayersIcon size={14} />
              <span>Categories</span>
              <ChevronRightIcon
                size={14}
                className={`transition-transform duration-150 ${
                  openMenu === "categories" ? "rotate-90" : ""
                }`}
              />
            </button>

            {openMenu === "categories" && (
              <div
                role="menu"
                aria-label="All Benefit and Grant Categories"
                className="absolute left-0 top-full mt-2.5 w-[min(700px,calc(100vw-2rem))] rounded-2xl border border-[#563d2b] bg-[#291b12] p-4 shadow-2xl"
              >
                <div className="mb-3 flex items-center justify-between border-b border-[#442e20] pb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
                    All Benefit &amp; Grant Categories
                  </span>
                  <Link
                    href="/#categories"
                    onClick={() => setOpenMenu(null)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#decbb7] hover:text-[#fbf7f2]"
                  >
                    <span>Directory Overview</span>
                    <ArrowRightIcon size={12} />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-3">
                  {ALL_CATEGORY_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="group flex items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#332217] text-[#e7ba8c] group-hover:bg-[#b3743c] group-hover:text-[#ffffff]">
                        <CategoryIcon slug={item.href} size={13} />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Calculators & Interactive Screeners Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("calculators")}
              aria-expanded={openMenu === "calculators"}
              aria-haspopup="true"
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] ${
                openMenu === "calculators"
                  ? "bg-[#3c291d] text-[#fbf7f2]"
                  : "text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              }`}
            >
              <span>Calculators</span>
              <ChevronRightIcon
                size={13}
                className={`transition-transform duration-150 ${
                  openMenu === "calculators" ? "rotate-90" : ""
                }`}
              />
            </button>

            {openMenu === "calculators" && (
              <div
                role="menu"
                aria-label="Eligibility Calculators and Live Screeners"
                className="absolute left-0 top-full mt-2.5 w-[min(450px,calc(100vw-2rem))] rounded-2xl border border-[#563d2b] bg-[#291b12] p-3.5 shadow-2xl"
              >
                <p className="mb-2 border-b border-[#442e20] pb-2 text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
                  Eligibility Calculators &amp; Live Tools
                </p>
                <div className="space-y-1">
                  {CALCULATOR_TOOLS.map((tool) => {
                    const IconComp = tool.icon;
                    return (
                      <Link
                        key={tool.href}
                        href={tool.href}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="group flex items-start gap-2.5 rounded-xl px-3 py-2 transition-colors hover:bg-[#3c291d]"
                      >
                        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#332217] text-[#e7ba8c] group-hover:bg-[#b3743c] group-hover:text-[#ffffff]">
                          <IconComp size={14} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#fbf7f2]">
                            {tool.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#decbb7]">{tool.subtitle}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Use Cases Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("use-cases")}
              aria-expanded={openMenu === "use-cases"}
              aria-haspopup="true"
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] ${
                openMenu === "use-cases"
                  ? "bg-[#3c291d] text-[#fbf7f2]"
                  : "text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              }`}
            >
              <span>Use Cases</span>
              <ChevronRightIcon
                size={13}
                className={`transition-transform duration-150 ${
                  openMenu === "use-cases" ? "rotate-90" : ""
                }`}
              />
            </button>

            {openMenu === "use-cases" && (
              <div
                role="menu"
                aria-label="Browse by Use Case"
                className="absolute right-0 top-full mt-2.5 w-[min(450px,calc(100vw-2rem))] rounded-2xl border border-[#563d2b] bg-[#291b12] p-3.5 shadow-2xl xl:left-0 xl:right-auto"
              >
                <p className="mb-2 border-b border-[#442e20] pb-2 text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
                  Find Aid by Who You Are
                </p>
                <div className="space-y-1">
                  {USE_CASES.map((uc) => {
                    const IconComp = uc.icon;
                    return (
                      <Link
                        key={uc.title}
                        href={uc.href}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="group flex items-start gap-2.5 rounded-xl px-3 py-2 transition-colors hover:bg-[#3c291d]"
                      >
                        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#332217] text-[#e7ba8c] group-hover:bg-[#b3743c] group-hover:text-[#ffffff]">
                          <IconComp size={14} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#fbf7f2]">
                            {uc.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#decbb7]">{uc.subtitle}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/#gov-levels"
            className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e]"
          >
            Federal &amp; State
          </Link>

          <Link
            href="/#how-it-works"
            className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e]"
          >
            How It Works
          </Link>
        </nav>

        {/* Pill CTA & Mobile Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/categories/financial-assistance?tab=calculator"
            className="hidden items-center gap-2 whitespace-nowrap rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c] sm:inline-flex"
          >
            <span>Check Eligibility</span>
            <ArrowRightIcon size={14} />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#563d2b] bg-[#2f2016] text-[#fbf7f2] transition-colors hover:bg-[#3c291d] lg:hidden"
          >
            {mobileOpen ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-[#4c3525] bg-[#2b1d14] px-4 py-4 lg:hidden"
        >
          <div className="mx-auto max-w-7xl space-y-5">
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                Calculators &amp; Live Tools
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {CALCULATOR_TOOLS.map((tool) => {
                  const IconComp = tool.icon;
                  return (
                    <Link
                      key={tool.href}
                      href={tool.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <IconComp size={14} className="shrink-0 text-[#e7ba8c]" />
                        <span className="truncate">{tool.title}</span>
                      </span>
                      <ArrowRightIcon size={14} className="shrink-0 text-[#d1975e]" />
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                Browse by Use Case
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {USE_CASES.map((uc) => {
                  const IconComp = uc.icon;
                  return (
                    <Link
                      key={uc.title}
                      href={uc.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <IconComp size={14} className="shrink-0 text-[#e7ba8c]" />
                        <span className="truncate">{uc.title}</span>
                      </span>
                      <ArrowRightIcon size={14} className="shrink-0 text-[#d1975e]" />
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                All Categories
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {ALL_CATEGORY_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <CategoryIcon
                        slug={item.href}
                        size={14}
                        className="shrink-0 text-[#e7ba8c]"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ChevronRightIcon size={14} className="shrink-0 text-[#d1975e]" />
                  </Link>
                ))}
              </div>
            </div>

            <Link
              href="/categories/financial-assistance?tab=calculator"
              onClick={() => setMobileOpen(false)}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-4 py-2 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
            >
              <span>Check Eligibility</span>
              <ArrowRightIcon size={15} />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
