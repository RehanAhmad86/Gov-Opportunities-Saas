"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ORDERED_PAID_PLANS,
  type BillingInterval,
} from "@/config/billing/plan-entitlements";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { appendReturnToQuery } from "@/lib/auth/plan-status";
import type { PlanTier } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";

interface PricingWorkspaceProps {
  initialAuthenticated: boolean;
  initialUser: AuthUserDTO | null;
  initialSelectedPlan?: string;
  initialWelcome?: boolean;
  initialCheckoutStatus?: string;
  initialInterval?: BillingInterval;
  returnTo?: string;
  manualActivationAllowed: boolean;
  selfServeBillingEnabled: boolean;
}

const PRICING_FAQS = [
  {
    q: "Can I switch plans or cancel later?",
    a: "Yes. Upgrade, downgrade, or cancel anytime from your Billing dashboard with no lock-in.",
  },
  {
    q: "Do you charge fees when I apply?",
    a: "Never. We organize public programs and link you straight to official portals at zero extra cost.",
  },
  {
    q: "What if I can't find a specific grant?",
    a: "Paid plans let you request missing grants—our team finds verified portals so you can import them straight into your pipeline.",
  },
];

export default function PricingWorkspace({
  initialAuthenticated,
  initialUser,
  initialSelectedPlan = "",
  initialWelcome = false,
  initialCheckoutStatus = "",
  initialInterval,
  returnTo,
  manualActivationAllowed,
  selfServeBillingEnabled,
}: PricingWorkspaceProps) {
  const router = useRouter();
  const [interval, setInterval] = useState<BillingInterval>(
    initialInterval ?? "monthly"
  );
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentTier = initialUser?.planSnapshot.tier ?? "free";
  const currentInterval = initialUser?.planSnapshot.billingInterval ?? null;
  const isCheckoutCanceled = initialCheckoutStatus === "canceled";

  async function handleSelectPaidPlan(planTier: Exclude<PlanTier, "free">) {
    setError(null);
    if (!selfServeBillingEnabled) {
      return;
    }
    if (!initialAuthenticated) {
      const regTarget = appendReturnToQuery(
        `/register?next=${encodeURIComponent(`/grants/pricing?plan=${planTier}&interval=${interval}`)}`,
        returnTo
      );
      router.push(regTarget);
      return;
    }

    setBusyTier(planTier);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planTier, billingInterval: interval }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: string;
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to update membership plan.");
        setBusyTier(null);
        return;
      }
      if (data.mode === "redirect" && data.redirectUrl) {
        window.location.assign(data.redirectUrl);
        return;
      }
      window.dispatchEvent(new Event("fga-auth-changed"));
      router.push(
        appendReturnToQuery("/dashboard/billing?checkout=success", returnTo)
      );
      router.refresh();
    } catch {
      setError("Network error while updating your plan.");
      setBusyTier(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Welcome / Unlock Banner */}
      {(initialWelcome || currentTier === "free") && (
        <div className="rounded-2xl border border-[#e2ceb5] bg-gradient-to-br from-[#2b1d14] to-[#432c1d] p-5 text-[#fbf7f2] shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#724e35] bg-[#362418] px-3 py-0.5 text-[11px] font-semibold text-[#f3cfa4]">
                <ShieldCheckIcon size={12} />
                {initialWelcome
                  ? "Welcome! Your Account Is Ready"
                  : "Unlock Full Member Access"}
              </span>
                <h2 className="mt-2.5 text-lg font-semibold text-[#fbf7f2] sm:text-xl">
                  Automate deadline tracking, eligibility math, and application readiness.
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#e6d6c3] sm:text-sm">
                  {selfServeBillingEnabled
                    ? "Browsing public grants and official links is always free. Pick a workspace plan for Grant Pipeline tracking, higher calculator limits, deadline alerts, statutory threshold checks, and printable PDFs."
                    : "Paid workspace memberships are launching soon. Browse upcoming tiers below—public program browsing and starter calculators remain free now."}
                </p>
              </div>
              <div className="grid shrink-0 grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-[#65452e] bg-[#241811]/70 px-3 py-2">
                  <p className="text-base font-bold text-[#f3cfa4] sm:text-lg">7</p>
                  <p className="text-[11px] text-[#decbb7]">Calculators</p>
                </div>
                <div className="rounded-xl border border-[#65452e] bg-[#241811]/70 px-3 py-2">
                  <p className="text-base font-bold text-[#f3cfa4] sm:text-lg">PDFs</p>
                  <p className="text-[11px] text-[#decbb7]">Exports</p>
                </div>
                <div className="rounded-xl border border-[#65452e] bg-[#241811]/70 px-3 py-2">
                  <p className="text-base font-bold text-[#f3cfa4] sm:text-lg">Alerts</p>
                  <p className="text-[11px] text-[#decbb7]">Calendar Sync</p>
                </div>
              </div>
          </div>
        </div>
      )}

      {/* Billing Interval Bar */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-5 py-3.5 sm:flex-row">
        <div className="inline-flex items-center gap-2 text-xs text-[#594436]">
          <ShieldCheckIcon size={15} className="shrink-0 text-[#8a572a]" />
          <span>
            {!selfServeBillingEnabled
              ? "Online payments are coming soon — paid plan checkout is currently paused."
              : manualActivationAllowed
                ? "Preview Billing Mode active — plans activate right away without a card."
                : "Cancel or switch plans anytime from your billing dashboard."}
          </span>
        </div>

        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex rounded-full border border-[#d6c5af] bg-[#faf6f0] p-1"
        >
          <button
            type="button"
            onClick={() => setInterval("monthly")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              interval === "monthly"
                ? "bg-[#231710] text-[#fbf7f2]"
                : "text-[#594436] hover:text-[#1f140e]"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setInterval("annual")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              interval === "annual"
                ? "bg-[#231710] text-[#fbf7f2]"
                : "text-[#594436] hover:text-[#1f140e]"
            }`}
          >
            Annual (2 months free)
          </button>
        </div>
      </div>

      {isCheckoutCanceled ? (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
        >
          Checkout was canceled before payment. No charges were made — select any plan below whenever you are ready.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      {/* 3 Spacious Paid Membership Cards (No Free Card) */}
      <div className="grid auto-rows-fr grid-cols-1 gap-5 lg:grid-cols-3">
        {ORDERED_PAID_PLANS.map((plan) => {
          const price =
            interval === "annual" ? plan.annualPriceUsd : plan.monthlyPriceUsd;
          const isCurrentTier = initialAuthenticated && currentTier === plan.tier;
          const isCurrentExact =
            isCurrentTier && (!currentInterval || currentInterval === interval);
          const isHighlighted =
            plan.recommended || initialSelectedPlan === plan.tier;

          return (
            <div
              key={plan.tier}
              className={`flex h-full flex-col justify-between rounded-2xl border p-6 transition-shadow ${
                isHighlighted
                  ? "border-[#5c371d] bg-[#2b1d14] text-[#fbf7f2] shadow-lg"
                  : "border-[#e4d8c8] bg-[#ffffff] text-[#1f140e] shadow-xs"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold">{plan.name}</h2>
                  <div className="flex items-center gap-1.5">
                    {isCurrentTier ? (
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#ffffff]">
                        Current Plan
                      </span>
                    ) : null}
                    {plan.recommended ? (
                      <span className="rounded-full bg-[#b3743c] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#ffffff]">
                        Most Popular
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold tracking-tight">
                    ${price}
                  </span>
                  <span
                    className={`text-xs ${
                      isHighlighted ? "text-[#decbb7]" : "text-[#594436]"
                    }`}
                  >
                    {interval === "annual" ? "/ year" : "/ month"}
                  </span>
                </div>

                <p
                  className={`mt-1.5 text-xs ${
                    isHighlighted ? "text-[#decbb7]" : "text-[#594436]"
                  }`}
                >
                  {plan.tagline}
                </p>

                <ul className="mt-5 space-y-2 border-t border-current/15 pt-5 text-[13px]">
                  {plan.highlights.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircleIcon
                        size={15}
                        className={`mt-0.5 shrink-0 ${
                          isHighlighted ? "text-[#e7ba8c]" : "text-[#8a572a]"
                        }`}
                      />
                      <span className="leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                {isCurrentExact ? (
                  <Link
                    href="/dashboard/billing"
                    className="inline-flex h-11 w-full items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-[#ffffff] hover:bg-emerald-700"
                  >
                    Manage Current Plan
                  </Link>
                ) : !selfServeBillingEnabled ? (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className={`inline-flex h-11 w-full cursor-not-allowed items-center justify-center rounded-full border px-4 text-xs font-semibold ${
                      isHighlighted
                        ? "border-[#724e35] bg-[#3b271a] text-[#decbb7]"
                        : "border-[#d6c5af] bg-[#f3ece2] text-[#6e5a49]"
                    }`}
                  >
                    <span>Online Billing Coming Soon</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyTier !== null}
                    onClick={() =>
                      void handleSelectPaidPlan(plan.tier as Exclude<PlanTier, "free">)
                    }
                    className={`inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      isHighlighted
                        ? "bg-[#b3743c] text-[#ffffff] hover:bg-[#9c612e]"
                        : "bg-[#231710] text-[#fbf7f2] hover:bg-[#3c291d]"
                    }`}
                  >
                    <span>
                      {busyTier === plan.tier
                        ? manualActivationAllowed
                          ? "Activating..."
                          : "Redirecting to Checkout..."
                        : initialAuthenticated
                          ? currentTier !== "free"
                            ? `Switch to ${plan.name}`
                            : `Choose ${plan.name}`
                          : `Get Started with ${plan.name}`}
                    </span>
                    <ArrowRightIcon size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Simple FAQs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PRICING_FAQS.map((faq) => (
          <div
            key={faq.q}
            className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4"
          >
            <p className="text-xs font-semibold text-[#1f140e]">{faq.q}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#594436]">
              {faq.a}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
