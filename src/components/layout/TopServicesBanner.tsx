"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
} from "@/components/ui/Icons";
import { TOP_BANNER_SLIDES } from "@/config/platform/services-catalog";

const DISMISS_STORAGE_KEY = "gg_top_services_banner_hidden";
const DISMISS_EVENT = "gg-top-banner-changed";

function subscribeBannerDismissed(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(DISMISS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(DISMISS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getBannerDismissedSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === "1";
}

function getBannerDismissedServerSnapshot(): boolean {
  return false;
}

export default function TopServicesBanner() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const dismissed = useSyncExternalStore(
    subscribeBannerDismissed,
    getBannerDismissedSnapshot,
    getBannerDismissedServerSnapshot
  );

  useEffect(() => {
    if (paused || dismissed) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % TOP_BANNER_SLIDES.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, [paused, dismissed]);

  if (dismissed) {
    return null;
  }

  const active = TOP_BANNER_SLIDES[index] ?? TOP_BANNER_SLIDES[0];

  const handlePrev = () => {
    setIndex(
      (prev) => (prev - 1 + TOP_BANNER_SLIDES.length) % TOP_BANNER_SLIDES.length
    );
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % TOP_BANNER_SLIDES.length);
  };

  const handleDismiss = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
      window.dispatchEvent(new Event(DISMISS_EVENT));
    }
  };

  return (
    <div
      role="region"
      aria-label="GrabGrant services and membership highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="w-full border-b border-[#5c3e2a] bg-gradient-to-r from-[#2c1c12] via-[#3a2517] to-[#2c1c12] text-[#fbf7f2]"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-3 py-2 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:px-6">
        {/* Complete, Wrapping Slide Copy (Zero Truncation on Any Screen) */}
        <div
          key={active.id}
          className="anim-fade-up flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-snug sm:text-[13px]"
        >
          <span className="inline-flex shrink-0 items-center rounded-full border border-[#c98a50]/50 bg-[#b3743c]/25 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#f3cfa4]">
            {active.badge}
          </span>
          <p className="min-w-0 flex-1 break-words text-[#fbf7f2]">
            {active.message}
          </p>
        </div>

        {/* Action Link + Slide Controls */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 lg:justify-end">
          <div className="flex items-center gap-2">
            <Link
              href={active.ctaHref}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#b3743c] px-3 py-1 text-[11px] font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c]"
            >
              <span>{active.ctaLabel}</span>
              <ArrowRightIcon size={11} className="shrink-0" />
            </Link>

            <Link
              href="/benefits"
              className="whitespace-nowrap text-[11px] font-semibold text-[#e7ba8c] underline-offset-4 hover:text-[#fbf7f2] hover:underline"
            >
              All Benefits
            </Link>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous service highlight"
              className="grid h-7 w-7 place-items-center rounded-full border border-[#5c3e2a] bg-[#231710]/70 text-[#decbb7] transition-colors hover:border-[#b3743c] hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={13} />
            </button>
            <span
              aria-live="polite"
              className="min-w-[2.4rem] text-center font-mono text-[10.5px] text-[#decbb7]"
            >
              {index + 1}/{TOP_BANNER_SLIDES.length}
            </span>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next service highlight"
              className="grid h-7 w-7 place-items-center rounded-full border border-[#5c3e2a] bg-[#231710]/70 text-[#decbb7] transition-colors hover:border-[#b3743c] hover:text-[#fbf7f2]"
            >
              <ChevronRightIcon size={13} />
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Hide announcement banner"
              className="ml-0.5 grid h-7 w-7 place-items-center rounded-full text-[#decbb7]/80 transition-colors hover:bg-[#4c3525]/60 hover:text-[#fbf7f2]"
            >
              <CloseIcon size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
