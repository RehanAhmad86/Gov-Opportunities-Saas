"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon, CloseIcon, CompassIcon, MenuIcon } from "@/components/ui/Icons";

const NAV_LINKS = [
  { label: "Financial (01)", href: "/categories/financial-assistance" },
  { label: "Housing (02)", href: "/categories/housing-assistance" },
  { label: "Healthcare (03)", href: "/categories/healthcare-and-medical-support" },
  { label: "Childcare (04)", href: "/categories/childcare-and-family-support" },
  { label: "Energy (05)", href: "/categories/energy-and-utility-assistance" },
  { label: "EV & Transit (06)", href: "/categories/ev-and-transportation-incentives" },
  { label: "Education (07)", href: "/categories/education-and-scholarships" },
  { label: "Training (08)", href: "/categories/free-training-and-skill-dev" },
  { label: "Legal Aid (09)", href: "/categories/legal-assistance" },
  { label: "Business (10)", href: "/categories/business-grants-and-funding" },
  { label: "Nonprofits (11)", href: "/categories/nonprofit-and-ngo-funding" },
  { label: "Employment & UI (12)", href: "/categories/employment-and-unemployment" },
  { label: "Agriculture & Rural (13)", href: "/categories/agriculture-and-rural-dev" },
  { label: "Environment (14)", href: "/categories/environment-and-sustainability" },
  { label: "Seniors & Retirement (15)", href: "/categories/senior-citizens-and-retirement" },
  { label: "All Categories", href: "/#categories" },
];

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-20 w-full border-b border-[#4c3525] bg-[#231710]/95 text-[#fbf7f2] backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:h-[60px] sm:px-6 lg:px-8">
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

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d1975e]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Pill CTA & Mobile Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/categories/financial-assistance"
            className="hidden items-center gap-2 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c] sm:inline-flex"
          >
            <span>Explore Live Cat. 01</span>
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
          className="border-t border-[#4c3525] bg-[#2b1d14] px-4 py-3 lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[42px] items-center justify-between rounded-full px-4 py-2 text-sm font-medium text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
              >
                <span>{item.label}</span>
                <ArrowRightIcon size={15} className="text-[#d1975e]" />
              </Link>
            ))}
            <Link
              href="/categories/financial-assistance"
              onClick={() => setMobileOpen(false)}
              className="mt-1.5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#b3743c] px-4 py-2 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
            >
              <span>Explore Live Cat. 01</span>
              <ArrowRightIcon size={15} />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
