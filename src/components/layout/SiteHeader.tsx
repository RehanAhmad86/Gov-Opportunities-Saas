"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircleIcon,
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
  MapPinIcon,
  MedalStarIcon,
  MenuIcon,
  SearchIcon,
  SeniorClockIcon,
  ShieldCheckIcon,
  StorefrontIcon,
  UsersFamilyIcon,
} from "@/components/ui/Icons";
import type { AuthUserDTO } from "@/types/auth";

type DesktopMenuKey =
  | "categories"
  | "calculators"
  | "use-cases"
  | "account"
  | null;

const ALL_CATEGORY_LINKS = [
  { label: "Financial Assistance", href: "/grants/categories/financial-assistance" },
  { label: "Housing & Shelter", href: "/grants/categories/housing-assistance" },
  { label: "Healthcare & Medical", href: "/grants/categories/healthcare-and-medical-support" },
  { label: "Childcare & Family", href: "/grants/categories/childcare-and-family-support" },
  { label: "Energy & Utilities", href: "/grants/categories/energy-and-utility-assistance" },
  { label: "EV & Transportation", href: "/grants/categories/ev-and-transportation-incentives" },
  { label: "Education & Scholarships", href: "/grants/categories/education-and-scholarships" },
  { label: "Training & Skills", href: "/grants/categories/free-training-and-skill-dev" },
  { label: "Legal Aid", href: "/grants/categories/legal-assistance" },
  { label: "Business Grants", href: "/grants/categories/business-grants-and-funding" },
  { label: "Nonprofit & NGOs", href: "/grants/categories/nonprofit-and-ngo-funding" },
  { label: "Employment & UI", href: "/grants/categories/employment-and-unemployment" },
  { label: "Agriculture & Rural", href: "/grants/categories/agriculture-and-rural-dev" },
  { label: "Environment & Climate", href: "/grants/categories/environment-and-sustainability" },
  { label: "Seniors & Retirement", href: "/grants/categories/senior-citizens-and-retirement" },
  { label: "Disability & Veterans", href: "/grants/categories/disability-and-veterans-support" },
  { label: "Disaster, 211 & Community", href: "/grants/categories/other-government-community" },
];

const CALCULATOR_TOOLS = [
  {
    title: "2026 FPL & Safety-Net Calculator",
    subtitle: "Check 2026 poverty thresholds for SNAP, Medicaid, WIC & Lifeline",
    href: "/grants/calculators?tool=fpl",
    icon: CalculatorIcon,
  },
  {
    title: "2026 IRS EITC Credit Estimator",
    subtitle: "Rev. Proc. 2025-32 family tax credit up to $8,231 ($12,200 inv. cap)",
    href: "/grants/calculators?tool=eitc",
    icon: CalculatorIcon,
  },
  {
    title: "Senior COLA, IRMAA & $6,000 OBBBA",
    subtitle: "Estimate 2026/2027 Part B IRMAA, SSI & Schedule 1-A bonus deduction",
    href: "/grants/calculators?tool=senior",
    icon: SeniorClockIcon,
  },
  {
    title: "Disability ABLE (<46), SGA & GI Bill",
    subtitle: "Check 2026/2027 Blind & Non-Blind SGA, VA rating & live GIDS schools",
    href: "/grants/calculators?tool=disability",
    icon: MedalStarIcon,
  },
  {
    title: "2026–27 Pell & College Scorecard",
    subtitle: "Estimate $7,395 Max Pell & compare live college net prices",
    href: "/grants/calculators?tool=education",
    icon: GraduationCapIcon,
  },
  {
    title: "ZIP Utility Rates & EV Chargers",
    subtitle: "NREL utility rates, nearby EV chargers & active state rebate rules",
    href: "/grants/calculators?tool=energy",
    icon: CarPlugIcon,
  },
  {
    title: "Disaster IHP, Recalls & State UI",
    subtitle: "Live OpenFEMA counties, CPSC safety recalls, BLS UI & NAUPA money",
    href: "/grants/calculators?tool=disaster",
    icon: LifeBuoyIcon,
  },
];

const USE_CASES = [
  {
    title: "Families & Everyday Households",
    subtitle: "Food aid, cash support, childcare subsidies & utility bills",
    href: "/grants/use-cases/families-and-households",
    icon: UsersFamilyIcon,
  },
  {
    title: "Students & Career Switchers",
    subtitle: "2026–27 Pell grants, free job training & UI benefits",
    href: "/grants/use-cases/students-and-job-seekers",
    icon: BriefcaseIcon,
  },
  {
    title: "Retirees & Aging Parents",
    subtitle: "Social Security COLA, Medicare relief, $6k tax rule & AAA",
    href: "/grants/use-cases/seniors-and-retirees",
    icon: SeniorClockIcon,
  },
  {
    title: "Veterans & People with Disabilities",
    subtitle: "SSDI/SSI, ABLE (<46), VA comp, SAH housing & free VSOs",
    href: "/grants/use-cases/veterans-and-disability",
    icon: MedalStarIcon,
  },
  {
    title: "Small Businesses & Nonprofits",
    subtitle: "SAM.gov UEI & AOR track, SBIR/STTR, 501(c)(3) & USDA grants",
    href: "/grants/use-cases/business-and-nonprofits",
    icon: StorefrontIcon,
  },
  {
    title: "Disaster Relief & Emergency 211",
    subtitle: "OpenFEMA county IA, emergency 211 food banks & recalls",
    href: "/grants/use-cases/disaster-recovery",
    icon: LifeBuoyIcon,
  },
  {
    title: "Renters & First-Time Buyers",
    subtitle: "Match Section 8 PHAs, rental relief & homebuyer grants",
    href: "/grants/finder?goal=housing",
    icon: HomeIcon,
  },
];

export default function SiteHeader() {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<DesktopMenuKey>(null);
  const [authUser, setAuthUser] = useState<AuthUserDTO | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            user?: AuthUserDTO | null;
          };
          setAuthUser(data.authenticated ? (data.user ?? null) : null);
        } else {
          setAuthUser(null);
        }
      } catch {
        if (active) setAuthUser(null);
      } finally {
        if (active) setAuthLoaded(true);
      }
    };

    void loadSession();
    const onAuthChanged = () => {
      void loadSession();
    };
    window.addEventListener("fga-auth-changed", onAuthChanged);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setOpenMenu(null);
      }
    };
    const onMouseDown = (event: MouseEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onMouseDown);
    return () => {
      active = false;
      window.removeEventListener("fga-auth-changed", onAuthChanged);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

  const toggleMenu = (key: Exclude<DesktopMenuKey, null>) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const handleSignOut = async () => {
    setOpenMenu(null);
    setMobileOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthUser(null);
    window.dispatchEvent(new Event("fga-auth-changed"));
    router.refresh();
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 w-full border-b border-[#4c3525] bg-[#231710]/95 text-[#fbf7f2] backdrop-blur-md"
    >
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
              GrabGrant
            </span>
            <span className="hidden truncate text-[10.5px] font-medium tracking-wide text-[#decbb7] sm:block">
              US Public Aid &amp; Grant Directory
            </span>
          </span>
        </Link>

        {/* Focused Desktop Navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 lg:flex"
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
                <div className="mb-2 flex items-center justify-between border-b border-[#442e20] pb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
                    Find Aid by Who You Are
                  </p>
                  <Link
                    href="/grants/use-cases"
                    onClick={() => setOpenMenu(null)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#e7ba8c] hover:underline"
                  >
                    <span>All Playbooks</span>
                    <ArrowRightIcon size={12} />
                  </Link>
                </div>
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
            href="/grants/finder"
            className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3.5 xl:text-sm"
          >
            Aid Finder
          </Link>

          <Link
            href="/grants/local-help"
            className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3.5 xl:text-sm"
          >
            Local Help
          </Link>

          <Link
            href="/grants/alerts"
            className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3.5 xl:text-sm"
          >
            Alerts
          </Link>
        </nav>

        {/* Auth Actions & Mobile Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          {!authLoaded ? (
            <div className="hidden h-9 w-36 animate-pulse rounded-full bg-[#332217] sm:block" />
          ) : authUser ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => toggleMenu("account")}
                aria-expanded={openMenu === "account"}
                aria-haspopup="true"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#563d2b] bg-[#2f2016] px-3.5 py-1.5 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
              >
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[#b3743c] text-[10px] font-bold uppercase text-[#ffffff]">
                  {authUser.displayName.slice(0, 1)}
                </span>
                <span className="max-w-[110px] truncate">
                  {authUser.displayName}
                </span>
                <span className="rounded-full bg-[#3c291d] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[#e7ba8c]">
                  {authUser.planSnapshot.tier}
                </span>
              </button>

              {openMenu === "account" && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 top-full mt-2.5 w-64 rounded-2xl border border-[#563d2b] bg-[#291b12] p-2.5 shadow-2xl"
                >
                  <div className="border-b border-[#442e20] px-2.5 pb-2">
                    <p className="truncate text-xs font-semibold text-[#fbf7f2]">
                      {authUser.fullName || authUser.displayName}
                    </p>
                    <p className="truncate text-[11px] text-[#decbb7]">
                      {authUser.email || authUser.phoneMasked}
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <Link
                      href="/dashboard"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                    >
                      <span>Member Workspace Hub</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/dashboard/pipeline"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      <span>My Pipeline &amp; Appeals</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/dashboard/calculators"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      <span>Saved Checks &amp; Stacking</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/dashboard/readiness"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      <span>Doc Readiness &amp; SAM UEI</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/account"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      <span className="flex items-center gap-2">
                        <ShieldCheckIcon size={13} className="text-[#e7ba8c]" />
                        <span>Account &amp; Security</span>
                      </span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/dashboard/preferences"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      <span>Alert Preferences &amp; Calendar</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/dashboard/billing"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      <span>Plan &amp; Billing Quotas</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/grants/pricing"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                    >
                      <span>Compare Plans</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/grants/finder"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                    >
                      <span>Aid &amp; Grant Matcher</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <Link
                      href="/grants/calculators"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                    >
                      <span>Eligibility Calculators</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
                      className="mt-1 w-full rounded-xl border-t border-[#442e20] px-2.5 py-2 text-left text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:inline-flex">
              <Link
                href="/login"
                className="whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#b3743c] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
              >
                <span>Get Started</span>
                <ArrowRightIcon size={13} />
              </Link>
            </div>
          )}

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
                Directories &amp; Matcher
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                <Link
                  href="/grants/finder"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <SearchIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>Aid &amp; Grant Matcher</span>
                  </span>
                  <ArrowRightIcon size={14} className="shrink-0 text-[#d1975e]" />
                </Link>
                <Link
                  href="/grants/local-help"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <MapPinIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>Local Help Directory</span>
                  </span>
                  <ArrowRightIcon size={14} className="shrink-0 text-[#d1975e]" />
                </Link>
                <Link
                  href="/grants/alerts"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <AlertCircleIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>Deadlines &amp; Alerts</span>
                  </span>
                  <ArrowRightIcon size={14} className="shrink-0 text-[#d1975e]" />
                </Link>
                <Link
                  href="/grants/use-cases"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <LayersIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>All Use-Case Playbooks</span>
                  </span>
                  <ArrowRightIcon size={14} className="shrink-0 text-[#d1975e]" />
                </Link>
              </div>
            </div>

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

            {authUser ? (
              <div className="space-y-2 border-t border-[#442e20] pt-4">
                <div className="flex items-center justify-between px-2">
                  <div>
                    <p className="text-sm font-semibold text-[#fbf7f2]">
                      {authUser.fullName || authUser.displayName}
                    </p>
                    <p className="text-xs text-[#decbb7]">
                      {authUser.email || authUser.phoneMasked} ·{" "}
                      {authUser.planSnapshot.tier} plan
                    </p>
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full bg-[#b3743c] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff]"
                  >
                    Workspace
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#563d2b] px-4 py-2 text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 border-t border-[#442e20] pt-4">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#563d2b] px-4 py-2 text-sm font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-2 text-sm font-semibold text-[#ffffff] hover:bg-[#9c612e]"
                >
                  <span>Sign Up</span>
                  <ArrowRightIcon size={14} />
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
