"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ALL_PLAN_ENTRIES,
  type BillingInterval,
} from "@/config/billing/plan-entitlements";
import { ArrowRightIcon, CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import type { PlanTier } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";

interface PricingWorkspaceProps {
  initialAuthenticated: boolean;
  initialUser: AuthUserDTO | null;
  initialSelectedPlan?: string;
  manualActivationAllowed: boolean;
}

function formatCap(val: number, unit: string): string {
  if (val === -1) return `Unlimited ${unit}`;
  if (val === 0) return `Not included`;
  return `${val} ${unit}`;
}

export default function PricingWorkspace({
  initialAuthenticated,
  initialUser,
  initialSelectedPlan = "",
  manualActivationAllowed,
}: PricingWorkspaceProps) {
  const router = useRouter();
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentTier = initialUser?.planSnapshot.tier ?? "free";

  async function handleSelectPaidPlan(planTier: Exclude<PlanTier, "free">) {
    setError(null);
    if (!initialAuthenticated) {
      router.push(
        `/register?next=${encodeURIComponent(`/pricing?plan=${planTier}`)}`
      );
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
      router.push("/dashboard/billing?checkout=success");
      router.refresh();
    } catch {
      setError("Network error while updating your plan.");
      setBusyTier(null);
    }
  }

  return (
    <div className="space-y-10">
      {/* Top Controls & Status */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:flex-row">
        <div className="inline-flex items-center gap-2 text-xs text-[#594436]">
          <ShieldCheckIcon size={15} className="shrink-0 text-[#8a572a]" />
          <span>
            {manualActivationAllowed
              ? "Preview Billing Mode active — plans activate immediately on your account without a card."
              : "Live payment gateway required to change paid tiers."}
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

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      {/* Plan Cards */}
      <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {ALL_PLAN_ENTRIES.map((plan) => {
          const price =
            interval === "annual" ? plan.annualPriceUsd : plan.monthlyPriceUsd;
          const isCurrent = initialAuthenticated && currentTier === plan.tier;
          const isHighlighted =
            plan.recommended || initialSelectedPlan === plan.tier;

          return (
            <div
              key={plan.tier}
              className={`flex h-full flex-col justify-between rounded-2xl border p-5 ${
                isHighlighted
                  ? "border-[#5c371d] bg-[#2b1d14] text-[#fbf7f2] shadow-md"
                  : "border-[#e4d8c8] bg-[#ffffff] text-[#1f140e]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">{plan.name}</h2>
                  {plan.recommended ? (
                    <span className="rounded-full bg-[#b3743c] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#ffffff]">
                      Recommended
                    </span>
                  ) : isCurrent ? (
                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#ffffff]">
                      Current
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">${price}</span>
                  <span
                    className={`text-xs ${
                      isHighlighted ? "text-[#decbb7]" : "text-[#594436]"
                    }`}
                  >
                    {price === 0
                      ? "/ forever"
                      : interval === "annual"
                        ? "/ year"
                        : "/ month"}
                  </span>
                </div>

                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isHighlighted ? "text-[#decbb7]" : "text-[#594436]"
                  }`}
                >
                  {plan.tagline}
                </p>

                <ul className="mt-4 space-y-2 border-t border-current/15 pt-4 text-xs">
                  {plan.highlights.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircleIcon
                        size={14}
                        className={`mt-0.5 shrink-0 ${
                          isHighlighted ? "text-[#e7ba8c]" : "text-[#764827]"
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-3">
                {plan.tier === "free" ? (
                  initialAuthenticated ? (
                    <Link
                      href="/dashboard/billing"
                      className="inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#cbb8a0] px-4 py-2 text-xs font-semibold text-[#3f2d22] hover:bg-[#faf6f0]"
                    >
                      {isCurrent ? "Current Baseline Plan" : "Manage in Billing"}
                    </Link>
                  ) : (
                    <Link
                      href="/register"
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-[#cbb8a0] px-4 py-2 text-xs font-semibold text-[#3f2d22] hover:bg-[#faf6f0]"
                    >
                      <span>Sign Up Free</span>
                      <ArrowRightIcon size={13} />
                    </Link>
                  )
                ) : isCurrent ? (
                  <Link
                    href="/dashboard/billing"
                    className="inline-flex min-h-[40px] w-full items-center justify-center rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-emerald-700"
                  >
                    Manage Current Plan
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={busyTier !== null}
                    onClick={() => void handleSelectPaidPlan(plan.tier as Exclude<PlanTier, "free">)}
                    className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      isHighlighted
                        ? "bg-[#b3743c] text-[#ffffff] hover:bg-[#9c612e]"
                        : "bg-[#231710] text-[#fbf7f2] hover:bg-[#3c291d]"
                    }`}
                  >
                    <span>
                      {busyTier === plan.tier
                        ? "Activating..."
                        : initialAuthenticated
                          ? `Switch to ${plan.name}`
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

      {/* Detailed Feature & Quota Matrix */}
      <div className="overflow-x-auto rounded-2xl border border-[#e4d8c8] bg-[#ffffff]">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-[#e4d8c8] bg-[#faf6f0] text-[#3f2d22]">
            <tr>
              <th className="px-4 py-3 font-semibold">Included Capability</th>
              {ALL_PLAN_ENTRIES.map((p) => (
                <th key={p.tier} className="px-4 py-3 font-semibold">
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0e7da] text-[#594436]">
            <tr>
              <td className="px-4 py-3 font-medium text-[#1f140e]">
                Application Pipeline Slots
              </td>
              {ALL_PLAN_ENTRIES.map((p) => (
                <td key={p.tier} className="px-4 py-3">
                  {formatCap(p.entitlements.savedPipelineMax, "items")}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#1f140e]">
                Saved Calculator Snapshots
              </td>
              {ALL_PLAN_ENTRIES.map((p) => (
                <td key={p.tier} className="px-4 py-3">
                  {formatCap(p.entitlements.savedCalculationsMax, "checks")}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#1f140e]">
                Single-Grant Brief PDFs / mo
              </td>
              {ALL_PLAN_ENTRIES.map((p) => (
                <td key={p.tier} className="px-4 py-3">
                  {formatCap(p.entitlements.pdfBriefsPerMonth, "PDFs")}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#1f140e]">
                Pipeline &amp; Compare PDFs / mo
              </td>
              {ALL_PLAN_ENTRIES.map((p) => (
                <td key={p.tier} className="px-4 py-3">
                  {formatCap(p.entitlements.pdfReportsPerMonth, "PDFs")}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#1f140e]">
                Missing-Grant Sourcing Requests / mo
              </td>
              {ALL_PLAN_ENTRIES.map((p) => (
                <td key={p.tier} className="px-4 py-3">
                  {formatCap(p.entitlements.conciergeRequestsPerMonth, "requests")}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#1f140e]">
                Email Alert Cadence
              </td>
              {ALL_PLAN_ENTRIES.map((p) => (
                <td key={p.tier} className="px-4 py-3 capitalize">
                  {p.entitlements.emailDigestCadence} ({p.entitlements.preferenceCategoriesMax} cats)
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#1f140e]">
                Document Readiness &amp; Appeals
              </td>
              {ALL_PLAN_ENTRIES.map((p) => (
                <td key={p.tier} className="px-4 py-3">
                  {p.entitlements.readinessTrackerLevel === "none"
                    ? "Not included"
                    : p.entitlements.readinessTrackerLevel === "household_and_track_b"
                      ? "Household + Track B UEI & Appeals"
                      : "Household Freshness + Appeals"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
