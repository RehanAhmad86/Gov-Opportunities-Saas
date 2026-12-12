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
      {initialWelcome ? (
        <div className="mx-auto max-w-3xl rounded-xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-center text-xs font-medium text-[#2b1d14]">
          Welcome! Your account is ready — pick a workspace plan below whenever you need extra tools.
        </div>
      ) : null}

      {/* Centered Billing Interval Toggle (no full-width container box) */}
      <div className="flex flex-col items-center gap-2 text-center">
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex rounded-full border border-[#d6c5af] bg-[#faf6f0] p-1"
        >
          <button
            type="button"
            onClick={() => setInterval("monthly")}
            className={`rounded-full px-5 py-1.5 text-xs font-semibold transition-colors ${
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
            className={`rounded-full px-5 py-1.5 text-xs font-semibold transition-colors ${
              interval === "annual"
                ? "bg-[#231710] text-[#fbf7f2]"
                : "text-[#594436] hover:text-[#1f140e]"
            }`}
          >
            Annual (2 months free)
          </button>
        </div>

        {!selfServeBillingEnabled ? (
          <p className="text-xs text-[#594436]">
            Online payments are coming soon — paid plan checkout is currently paused.
          </p>
        ) : manualActivationAllowed ? (
          <p className="text-xs text-[#594436]">
            Preview Billing Mode active — plans activate right away without a card.
          </p>
        ) : null}
      </div>

      {isCheckoutCanceled ? (
        <div
          role="status"
          className="mx-auto max-w-3xl rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-center text-xs font-medium text-amber-900"
        >
          Checkout was canceled before payment. No charges were made — select any plan below whenever you are ready.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-xs font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      {/* 3 Paid Membership Cards (Original Palette & Floating Top Badges) */}
      <div className="grid auto-rows-fr grid-cols-1 gap-6 pt-3 lg:grid-cols-3">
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
              className={`relative flex h-full flex-col justify-between rounded-2xl border p-6 transition-shadow ${
                isHighlighted
                  ? "border-[#5c371d] bg-[#2b1d14] text-[#fbf7f2] shadow-lg"
                  : "border-[#e4d8c8] bg-[#ffffff] text-[#1f140e] shadow-xs"
              }`}
            >
              {/* Floating Top Edge Badges */}
              {isCurrentTier ? (
                <span className="absolute -top-3 left-6 rounded-full bg-emerald-600 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#ffffff] shadow-sm">
                  Current Plan
                </span>
              ) : null}

              {plan.recommended ? (
                <span className="absolute -top-3 right-6 rounded-full bg-[#b3743c] px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#ffffff] shadow-sm">
                  Most Popular
                </span>
              ) : null}

              <div>
                <h2 className="mt-1 text-2xl font-bold tracking-tight">
                  {plan.name}
                </h2>

                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tracking-tight">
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
                  className={`mt-2 text-xs ${
                    isHighlighted ? "text-[#decbb7]" : "text-[#594436]"
                  }`}
                >
                  {plan.tagline}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-current/15 pt-5 text-[13px]">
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

              <div className="mt-7 pt-2">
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
                      void handleSelectPaidPlan(
                        plan.tier as Exclude<PlanTier, "free">
                      )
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
