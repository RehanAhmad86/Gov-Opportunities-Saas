"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TopServicesBanner from "@/components/layout/TopServicesBanner";
import { hasAdminUiAccess } from "@/lib/auth/admin-policy";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  CalculatorIcon,
  CarPlugIcon,
  CategoryIcon,
  ChevronRightIcon,
  CloseIcon,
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

type MobileSectionKey = "categories" | "calculators" | "use-cases" | null;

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
  const pathname = usePathname();
  const hideTopBanner = Boolean(pathname?.startsWith("/dashboard"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<MobileSectionKey>(null);
  const [openMenu, setOpenMenu] = useState<DesktopMenuKey>(null);
  const [authUser, setAuthUser] = useState<AuthUserDTO | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openMenuImmediate = (key: Exclude<DesktopMenuKey, null>) => {
    clearCloseTimer();
    setOpenMenu(key);
  };

  const scheduleMenuClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu(null);
    }, 120);
  };

  const closeAllMenus = () => {
    clearCloseTimer();
    setOpenMenu(null);
  };

  const toggleMenu = (key: Exclude<DesktopMenuKey, null>) => {
    clearCloseTimer();
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const closeMobile = () => {
    setMobileOpen(false);
    setMobileSection(null);
  };

  const toggleMobileSection = (section: Exclude<MobileSectionKey, null>) => {
    setMobileSection((prev) => (prev === section ? null : section));
  };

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
      clearCloseTimer();
      window.removeEventListener("fga-auth-changed", onAuthChanged);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
        setMobileSection(null);
      }
    };
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("resize", onResize);
    };
  }, [mobileOpen]);

  const handleSignOut = async () => {
    closeAllMenus();
    closeMobile();
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthUser(null);
    window.dispatchEvent(new Event("fga-auth-changed"));
    router.refresh();
  };

  return (
    <>
      {!hideTopBanner && <TopServicesBanner />}
      <header
        ref={headerRef}
        className="sticky top-0 z-30 w-full border-b border-[#4c3525] bg-[#231710]/95 text-[#fbf7f2] backdrop-blur-md"
      >
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-5 lg:h-[60px] lg:gap-3 lg:px-6">
          {/* Brand Identity */}
          <Link
            href="/"
            onClick={closeAllMenus}
            className="flex min-w-0 shrink-0 items-center rounded-lg py-1 pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e]"
          >
            <Image
              src="/brand/grabgrant-lockup-light-on-dark.png"
              alt="GrabGrant — US Public Aid Workspace & Calculators"
              width={552}
              height={144}
              priority
              className="h-7 w-auto sm:h-8"
            />
          </Link>

          {/* Desktop Navigation (Hover + Click/Keyboard) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-0.5 lg:flex xl:gap-1"
          >
            {/* Categories Mega-Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => openMenuImmediate("categories")}
              onMouseLeave={scheduleMenuClose}
            >
              <button
                type="button"
                onClick={() => toggleMenu("categories")}
                aria-expanded={openMenu === "categories"}
                aria-haspopup="true"
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3.5 xl:text-sm ${
                  openMenu === "categories"
                    ? "bg-[#3c291d] text-[#fbf7f2]"
                    : "border border-[#563d2b] bg-[#2f2016] text-[#e7ba8c] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                }`}
              >
                <LayersIcon size={13} />
                <span>Categories</span>
                <ChevronRightIcon
                  size={13}
                  className={`transition-transform duration-150 ${
                    openMenu === "categories" ? "rotate-90" : ""
                  }`}
                />
              </button>

              {openMenu === "categories" && (
                <div className="absolute left-0 top-full z-40 pt-2">
                  <div
                    role="menu"
                    aria-label="All Benefit and Grant Categories"
                    className="anim-popover-in max-h-[calc(100dvh-4.75rem)] w-[min(640px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[#563d2b] bg-[#291b12] p-3 shadow-2xl"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#442e20] pb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                        All Benefit &amp; Grant Categories
                      </span>
                      <div className="flex items-center gap-3">
                        <Link
                          href="/grants/states"
                          onClick={closeAllMenus}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#e7ba8c] hover:underline"
                        >
                          <span>All 50 States</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/#categories"
                          onClick={closeAllMenus}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#decbb7] hover:text-[#fbf7f2]"
                        >
                          <span>Overview</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1 xl:grid-cols-3">
                      {ALL_CATEGORY_LINKS.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="group flex items-center gap-2 rounded-xl px-2 py-1.5 text-[12.5px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#332217] text-[#e7ba8c] group-hover:bg-[#b3743c] group-hover:text-[#ffffff]">
                            <CategoryIcon slug={item.href} size={12} />
                          </span>
                          <span className="truncate">{item.label}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Calculators & Live Screeners Dropdown (2-col compact to fit laptops) */}
            <div
              className="relative"
              onMouseEnter={() => openMenuImmediate("calculators")}
              onMouseLeave={scheduleMenuClose}
            >
              <button
                type="button"
                onClick={() => toggleMenu("calculators")}
                aria-expanded={openMenu === "calculators"}
                aria-haspopup="true"
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3.5 xl:text-sm ${
                  openMenu === "calculators"
                    ? "bg-[#3c291d] text-[#fbf7f2]"
                    : "text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                }`}
              >
                <span>Calculators</span>
                <ChevronRightIcon
                  size={12}
                  className={`transition-transform duration-150 ${
                    openMenu === "calculators" ? "rotate-90" : ""
                  }`}
                />
              </button>

              {openMenu === "calculators" && (
                <div className="absolute left-1/2 top-full z-40 -translate-x-1/2 pt-2">
                  <div
                    role="menu"
                    aria-label="Eligibility Calculators and Live Screeners"
                    className="anim-popover-in max-h-[calc(100dvh-4.75rem)] w-[min(580px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[#563d2b] bg-[#291b12] p-3 shadow-2xl"
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-[#442e20] pb-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                        Eligibility Calculators &amp; Live Tools
                      </p>
                      <Link
                        href="/grants/calculators"
                        onClick={closeAllMenus}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#e7ba8c] hover:underline"
                      >
                        <span>All Calculators</span>
                        <ArrowRightIcon size={12} />
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {CALCULATOR_TOOLS.map((tool) => {
                        const IconComp = tool.icon;
                        return (
                          <Link
                            key={tool.href}
                            href={tool.href}
                            role="menuitem"
                            onClick={closeAllMenus}
                            className="group flex items-start gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#3c291d]"
                          >
                            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#332217] text-[#e7ba8c] group-hover:bg-[#b3743c] group-hover:text-[#ffffff]">
                              <IconComp size={13} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12.5px] font-semibold text-[#fbf7f2]">
                                {tool.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#decbb7]">
                                {tool.subtitle}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Use Cases Dropdown (2-col compact to fit laptops) */}
            <div
              className="relative"
              onMouseEnter={() => openMenuImmediate("use-cases")}
              onMouseLeave={scheduleMenuClose}
            >
              <button
                type="button"
                onClick={() => toggleMenu("use-cases")}
                aria-expanded={openMenu === "use-cases"}
                aria-haspopup="true"
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3.5 xl:text-sm ${
                  openMenu === "use-cases"
                    ? "bg-[#3c291d] text-[#fbf7f2]"
                    : "text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                }`}
              >
                <span>Use Cases</span>
                <ChevronRightIcon
                  size={12}
                  className={`transition-transform duration-150 ${
                    openMenu === "use-cases" ? "rotate-90" : ""
                  }`}
                />
              </button>

              {openMenu === "use-cases" && (
                <div className="absolute left-1/2 top-full z-40 -translate-x-1/2 pt-2">
                  <div
                    role="menu"
                    aria-label="Browse by Use Case"
                    className="anim-popover-in max-h-[calc(100dvh-4.75rem)] w-[min(580px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[#563d2b] bg-[#291b12] p-3 shadow-2xl"
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-[#442e20] pb-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                        Find Aid by Who You Are
                      </p>
                      <Link
                        href="/grants/use-cases"
                        onClick={closeAllMenus}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#e7ba8c] hover:underline"
                      >
                        <span>All Playbooks</span>
                        <ArrowRightIcon size={12} />
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {USE_CASES.map((uc) => {
                        const IconComp = uc.icon;
                        return (
                          <Link
                            key={uc.title}
                            href={uc.href}
                            role="menuitem"
                            onClick={closeAllMenus}
                            className="group flex items-start gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#3c291d]"
                          >
                            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#332217] text-[#e7ba8c] group-hover:bg-[#b3743c] group-hover:text-[#ffffff]">
                              <IconComp size={13} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12.5px] font-semibold text-[#fbf7f2]">
                                {uc.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#decbb7]">
                                {uc.subtitle}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/grants/finder"
              onClick={closeAllMenus}
              className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3 xl:text-sm"
            >
              Aid Finder
            </Link>

            <Link
              href="/grants/local-help"
              onClick={closeAllMenus}
              className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3 xl:text-sm"
            >
              Local Help
            </Link>

            <Link
              href="/rfps"
              onClick={closeAllMenus}
              className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3 xl:text-sm ${
                pathname?.startsWith("/rfps")
                  ? "bg-[#3c291d] text-[#fbf7f2]"
                  : "text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              }`}
            >
              RFPs
            </Link>

            <Link
              href="/grants/alerts"
              onClick={closeAllMenus}
              className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e] xl:px-3 xl:text-sm"
            >
              Alerts
            </Link>
          </nav>

          {/* Auth Actions & Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!authLoaded ? (
              <div className="hidden h-8 w-32 animate-pulse rounded-full bg-[#332217] sm:block" />
            ) : authUser ? (
              <div
                className="relative hidden sm:block"
                onMouseEnter={() => openMenuImmediate("account")}
                onMouseLeave={scheduleMenuClose}
              >
                <button
                  type="button"
                  onClick={() => toggleMenu("account")}
                  aria-expanded={openMenu === "account"}
                  aria-haspopup="true"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#563d2b] bg-[#2f2016] px-2.5 py-1 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] lg:px-3 lg:py-1.5"
                >
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#b3743c] text-[10px] font-bold uppercase text-[#ffffff]">
                    {authUser.displayName.slice(0, 1)}
                  </span>
                  <span className="max-w-[96px] truncate xl:max-w-[120px]">
                    {authUser.displayName}
                  </span>
                  <span className="rounded-full bg-[#3c291d] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[#e7ba8c]">
                    {authUser.planSnapshot.tier}
                  </span>
                </button>

                {openMenu === "account" && (
                  <div className="absolute right-0 top-full z-40 pt-2">
                    <div
                      role="menu"
                      aria-label="Account menu"
                      className="anim-popover-in max-h-[calc(100dvh-4.75rem)] w-60 overflow-y-auto rounded-2xl border border-[#563d2b] bg-[#291b12] p-2 shadow-2xl"
                    >
                      <div className="border-b border-[#442e20] px-2.5 pb-1.5">
                        <p className="truncate text-xs font-semibold text-[#fbf7f2]">
                          {authUser.fullName || authUser.displayName}
                        </p>
                        <p className="truncate text-[11px] text-[#decbb7]">
                          {authUser.email || authUser.phoneMasked}
                        </p>
                      </div>
                      <div className="mt-1 space-y-0.5">
                        <Link
                          href="/dashboard"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                        >
                          <span>Member Workspace Hub</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        {hasAdminUiAccess(authUser) && (
                          <Link
                            href="/admin"
                            role="menuitem"
                            onClick={closeAllMenus}
                            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#fbf7f2] bg-[#3c291d]/70 hover:bg-[#3c291d]"
                          >
                            <span className="flex items-center gap-1.5">
                              <ShieldCheckIcon size={12} className="text-[#e7ba8c]" />
                              <span>Admin Data Sync Console</span>
                            </span>
                            <ArrowRightIcon size={12} />
                          </Link>
                        )}
                        <Link
                          href="/dashboard/pipeline"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                        >
                          <span>My Pipeline &amp; Appeals</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/dashboard/calculators"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                        >
                          <span>Saved Checks &amp; Stacking</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/dashboard/readiness"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                        >
                          <span>Doc Readiness &amp; SAM UEI</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/account"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                        >
                          <span className="flex items-center gap-1.5">
                            <ShieldCheckIcon size={12} className="text-[#e7ba8c]" />
                            <span>Account &amp; Security</span>
                          </span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/dashboard/preferences"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                        >
                          <span>Alert Preferences &amp; Calendar</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/dashboard/billing"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#fbf7f2] hover:bg-[#3c291d]"
                        >
                          <span>Plan &amp; Billing Quotas</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/grants/pricing"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                        >
                          <span>Compare Plans</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/grants/finder"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                        >
                          <span>Aid &amp; Grant Matcher</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <Link
                          href="/grants/calculators"
                          role="menuitem"
                          onClick={closeAllMenus}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                        >
                          <span>Eligibility Calculators</span>
                          <ArrowRightIcon size={12} />
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleSignOut()}
                          className="mt-1 w-full rounded-lg border-t border-[#442e20] px-2.5 py-1.5 text-left text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                        >
                          Sign Out
                        </button>
                      </div>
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
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#b3743c] px-3 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
                >
                  <span>Get Started</span>
                  <ArrowRightIcon size={12} />
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#563d2b] bg-[#2f2016] text-[#fbf7f2] transition-colors hover:bg-[#3c291d] lg:hidden"
            >
              {mobileOpen ? <CloseIcon size={17} /> : <MenuIcon size={17} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Sidebar Drawer (sibling outside <header> so fixed inset-0 is never clipped by backdrop-blur) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          {/* Dimmed Backdrop */}
          <div
            aria-hidden="true"
            onClick={closeMobile}
            className="anim-modal-backdrop fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          {/* Slide-Over Panel */}
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="anim-drawer-in relative z-10 flex h-[100dvh] w-[min(86vw,330px)] flex-col border-l border-[#4c3525] bg-[#231710] text-[#fbf7f2] shadow-2xl"
          >
            {/* Pinned Drawer Top Bar */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#442e20] px-4">
              <Link
                href="/"
                onClick={closeMobile}
                className="flex min-w-0 items-center gap-2"
              >
                <Image
                  src="/brand/grabgrant-mark-light-on-dark-128.png"
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0"
                />
                <span className="truncate text-sm font-bold tracking-tight text-[#fbf7f2]">
                  GrabGrant
                </span>
              </Link>
              <button
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#563d2b] bg-[#2f2016] text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            {/* Scrollable Compact Menu Body */}
            <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
              {/* Primary Directories */}
              <div className="space-y-0.5">
                <Link
                  href="/grants/finder"
                  onClick={closeMobile}
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <SearchIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>Aid &amp; Grant Matcher</span>
                  </span>
                  <ArrowRightIcon size={13} className="shrink-0 text-[#d1975e]" />
                </Link>
                <Link
                  href="/grants/local-help"
                  onClick={closeMobile}
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <MapPinIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>Local Assistance Offices</span>
                  </span>
                  <ArrowRightIcon size={13} className="shrink-0 text-[#d1975e]" />
                </Link>
                <Link
                  href="/rfps"
                  onClick={closeMobile}
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <BriefcaseIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>Federal RFPs (SAM.gov)</span>
                  </span>
                  <ArrowRightIcon size={13} className="shrink-0 text-[#d1975e]" />
                </Link>
                <Link
                  href="/grants/alerts"
                  onClick={closeMobile}
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
                >
                  <span className="flex items-center gap-2">
                    <AlertCircleIcon size={14} className="shrink-0 text-[#e7ba8c]" />
                    <span>Deadlines &amp; Alerts</span>
                  </span>
                  <ArrowRightIcon size={13} className="shrink-0 text-[#d1975e]" />
                </Link>
              </div>

              {/* Collapsible Categories Accordion */}
              <div className="rounded-xl border border-[#3e291c] bg-[#291b12]">
                <button
                  type="button"
                  onClick={() => toggleMobileSection("categories")}
                  aria-expanded={mobileSection === "categories"}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left"
                >
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-[#fbf7f2]">
                    <LayersIcon size={14} className="text-[#e7ba8c]" />
                    <span>Categories</span>
                    <span className="rounded-full bg-[#3c291d] px-1.5 py-0.5 text-[10px] font-semibold text-[#e7ba8c]">
                      {ALL_CATEGORY_LINKS.length}
                    </span>
                  </span>
                  <ChevronRightIcon
                    size={14}
                    className={`text-[#d1975e] transition-transform duration-150 ${
                      mobileSection === "categories" ? "rotate-90" : ""
                    }`}
                  />
                </button>
                {mobileSection === "categories" && (
                  <div className="space-y-0.5 border-t border-[#3e291c] px-1.5 py-1.5">
                    {ALL_CATEGORY_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMobile}
                        className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <CategoryIcon
                            slug={item.href}
                            size={13}
                            className="shrink-0 text-[#e7ba8c]"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ChevronRightIcon size={12} className="shrink-0 text-[#d1975e]" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Collapsible Calculators Accordion */}
              <div className="rounded-xl border border-[#3e291c] bg-[#291b12]">
                <button
                  type="button"
                  onClick={() => toggleMobileSection("calculators")}
                  aria-expanded={mobileSection === "calculators"}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left"
                >
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-[#fbf7f2]">
                    <CalculatorIcon size={14} className="text-[#e7ba8c]" />
                    <span>Calculators &amp; Screeners</span>
                    <span className="rounded-full bg-[#3c291d] px-1.5 py-0.5 text-[10px] font-semibold text-[#e7ba8c]">
                      {CALCULATOR_TOOLS.length}
                    </span>
                  </span>
                  <ChevronRightIcon
                    size={14}
                    className={`text-[#d1975e] transition-transform duration-150 ${
                      mobileSection === "calculators" ? "rotate-90" : ""
                    }`}
                  />
                </button>
                {mobileSection === "calculators" && (
                  <div className="space-y-0.5 border-t border-[#3e291c] px-1.5 py-1.5">
                    <Link
                      href="/grants/calculators"
                      onClick={closeMobile}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                    >
                      <span>Open All Calculators</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    {CALCULATOR_TOOLS.map((tool) => {
                      const IconComp = tool.icon;
                      return (
                        <Link
                          key={tool.href}
                          href={tool.href}
                          onClick={closeMobile}
                          className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <IconComp size={13} className="shrink-0 text-[#e7ba8c]" />
                            <span className="truncate">{tool.title}</span>
                          </span>
                          <ChevronRightIcon size={12} className="shrink-0 text-[#d1975e]" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Collapsible Use Cases Accordion */}
              <div className="rounded-xl border border-[#3e291c] bg-[#291b12]">
                <button
                  type="button"
                  onClick={() => toggleMobileSection("use-cases")}
                  aria-expanded={mobileSection === "use-cases"}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left"
                >
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-[#fbf7f2]">
                    <UsersFamilyIcon size={14} className="text-[#e7ba8c]" />
                    <span>Browse by Use Case</span>
                    <span className="rounded-full bg-[#3c291d] px-1.5 py-0.5 text-[10px] font-semibold text-[#e7ba8c]">
                      {USE_CASES.length}
                    </span>
                  </span>
                  <ChevronRightIcon
                    size={14}
                    className={`text-[#d1975e] transition-transform duration-150 ${
                      mobileSection === "use-cases" ? "rotate-90" : ""
                    }`}
                  />
                </button>
                {mobileSection === "use-cases" && (
                  <div className="space-y-0.5 border-t border-[#3e291c] px-1.5 py-1.5">
                    <Link
                      href="/grants/use-cases"
                      onClick={closeMobile}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                    >
                      <span>All Use-Case Playbooks</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                    {USE_CASES.map((uc) => {
                      const IconComp = uc.icon;
                      return (
                        <Link
                          key={uc.title}
                          href={uc.href}
                          onClick={closeMobile}
                          className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <IconComp size={13} className="shrink-0 text-[#e7ba8c]" />
                            <span className="truncate">{uc.title}</span>
                          </span>
                          <ChevronRightIcon size={12} className="shrink-0 text-[#d1975e]" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Pinned Compact Account / Auth Footer */}
            <div className="shrink-0 border-t border-[#442e20] bg-[#1c120c] px-3 py-3">
              {authUser ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#fbf7f2]">
                        {authUser.fullName || authUser.displayName}
                      </p>
                      <p className="truncate text-[11px] text-[#decbb7]">
                        {authUser.email || authUser.phoneMasked} ·{" "}
                        {authUser.planSnapshot.tier}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Link
                      href="/dashboard"
                      onClick={closeMobile}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-full bg-[#b3743c] px-3 py-1.5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
                    >
                      Workspace
                    </Link>
                    <Link
                      href="/account"
                      onClick={closeMobile}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-full border border-[#563d2b] px-3 py-1.5 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      Account
                    </Link>
                  </div>
                  {hasAdminUiAccess(authUser) && (
                    <Link
                      href="/admin"
                      onClick={closeMobile}
                      className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border border-[#563d2b] bg-[#2f2016] px-3 py-1 text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                    >
                      <ShieldCheckIcon size={12} />
                      <span>Admin Data Sync Console</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex min-h-[34px] w-full items-center justify-center rounded-full border border-[#442e20] px-3 py-1 text-xs font-semibold text-[#e7ba8c] hover:bg-[#3c291d]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={closeMobile}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#563d2b] px-3 py-1.5 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={closeMobile}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full bg-[#b3743c] px-3 py-1.5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
                  >
                    <span>Get Started</span>
                    <ArrowRightIcon size={12} />
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
