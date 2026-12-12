"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  ArrowRightIcon,
  CloseIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { appendReturnToQuery } from "@/lib/auth/plan-status";

interface UpgradeUnlockModalProps {
  open: boolean;
  onClose: () => void;
  isGuest: boolean;
  headline?: string;
  subline?: string;
  returnTo?: string;
}

const SELLING_POINTS = [
  "Personal Grant Pipeline & stage tracker",
  "Higher monthly calculator run quotas",
  "Printable PDF briefs & comparison reports",
  "Weekly, daily, or instant email alerts",
  "Live auto-updating .ics calendar sync",
  "Statutory threshold & rule-interaction notes",
  "Document readiness & renewal reminders",
  "Custom grant lookup research requests",
];

export default function UpgradeUnlockModal({
  open,
  onClose,
  isGuest,
  headline,
  subline,
  returnTo,
}: UpgradeUnlockModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const pricingNext = "/grants/pricing?welcome=1";
  const primaryHref = isGuest
    ? appendReturnToQuery(
        `/register?next=${encodeURIComponent(pricingNext)}`,
        returnTo
      )
    : appendReturnToQuery(pricingNext, returnTo);

  const loginHref = appendReturnToQuery(
    `/login?next=${encodeURIComponent(pricingNext)}`,
    returnTo
  );

  return (
    <div
      data-nosnippet=""
      className="anim-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-[#1f140e]/70 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-panel relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e4d8c8] bg-[#fffdfa] shadow-2xl sm:max-h-[calc(100dvh-2rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 bg-[#2b1d14] px-5 py-3.5 text-[#fbf7f2]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#f3cfa4]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#f3cfa4]" />
                <ShieldCheckIcon size={12} />
                <span>{isGuest ? "Free Account" : "Upgrade Plan"}</span>
              </div>
              <h2
                id="unlock-modal-title"
                className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-[#fbf7f2] sm:text-lg"
              >
                {headline ||
                  (isGuest
                    ? "Sign up to save checks & use workspace tools"
                    : "Upgrade your GrabGrant workspace & tool limits")}
              </h2>
              <p className="mt-0.5 text-xs text-[#decbb7]">
                {subline ||
                  (isGuest
                    ? "Public browsing is free. Create an account to save eligibility checks, track deadlines, and choose workspace plans."
                    : "Get higher calculator quotas, pipeline tracking, PDF exports, benefit stacking guides, and deadline alerts.")}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="shrink-0 rounded-full border border-[#5f412c] bg-[#362418] p-1.5 text-[#decbb7] transition-transform duration-150 hover:scale-105 hover:bg-[#4e3422] hover:text-white"
            >
              <CloseIcon size={15} />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
              What You&apos;ll Enjoy Inside
            </p>
            <span className="text-[11px] font-medium text-[#6e5a49]">
              And many more tools
            </span>
          </div>
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SELLING_POINTS.map((title, idx) => (
              <li
                key={title}
                style={{ animationDelay: `${40 + idx * 28}ms` }}
                className="anim-fade-up flex items-center gap-2 rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3 py-2 transition-transform duration-150 hover:translate-x-0.5"
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2b1d14] text-[10px] font-bold text-[#f3cfa4]">
                  {idx + 1}
                </span>
                <span className="min-w-0 text-xs font-medium text-[#241811]">
                  {title}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-2.5 text-center text-[11px] font-medium text-[#6e5a49]">
            Public grant browsing and official .gov links remain free on every tier.
          </p>
        </div>

        <div className="shrink-0 border-t border-[#efe5d7] bg-[#fffdfa] px-5 py-3">
          <div className="flex flex-col gap-1.5">
            <Link
              href={primaryHref}
              onClick={onClose}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#241811] px-4 py-2.5 text-sm font-semibold text-[#fbf7f2] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#3c291d]"
            >
              <span>
                {isGuest ? "Sign Up Now" : "View Membership Plans"}
              </span>
              <ArrowRightIcon
                size={14}
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>

            {isGuest ? (
              <p className="text-center text-xs text-[#6e5a49]">
                Already have an account?{" "}
                <Link
                  href={loginHref}
                  onClick={onClose}
                  className="font-semibold text-[#8a572a] underline underline-offset-2 hover:text-[#241811]"
                >
                  Sign in here
                </Link>
              </p>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-0.5 text-xs font-medium text-[#6e5a49] transition-colors hover:text-[#241811]"
              >
                Continue browsing free
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
