"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  PLAN_CATALOG,
  type PlanEntitlements,
} from "@/config/billing/plan-entitlements";
import { ArrowRightIcon, CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import type { SubscriptionSummaryDTO } from "@/services/billing/subscription.service";
import type { AuthUserDTO } from "@/types/auth";

interface BillingPortalPanelProps {
  user: AuthUserDTO;
  entitlements: PlanEntitlements;
  subscription: SubscriptionSummaryDTO | null;
  checkoutStatus?: string;
  checkoutError?: string;
  returnTo?: string;
  selfServeBillingEnabled: boolean;
}

function MeterRow({
  label,
  used,
  max,
}: {
  label: string;
  used: number;
  max: number;
}) {
  const unlimited = max === -1;
  const disabled = max === 0;
  const pct =
    unlimited || disabled ? 0 : Math.min(100, Math.round((used / max) * 100));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#3f2d22]">{label}</span>
        <span className="font-mono font-semibold text-[#1f140e]">
          {unlimited
            ? `${used} / Unlimited`
            : disabled
              ? `${used} / Locked`
              : `${used} / ${max}`}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#efe4d4]">
        <div
          className={`h-full rounded-full transition-all ${
            disabled ? "bg-[#cbb8a0]" : "bg-[#b3743c]"
          }`}
          style={{ width: unlimited ? "15%" : `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function BillingPortalPanel({
  user,
  entitlements,
  subscription,
  checkoutStatus,
  checkoutError,
  returnTo,
  selfServeBillingEnabled,
}: BillingPortalPanelProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    checkoutStatus === "failed"
      ? checkoutError ||
          "We could not verify that Polar checkout session. If your payment went through, Polar webhooks will finish syncing shortly."
      : null
  );
  const [pendingNotice, setPendingNotice] = useState<string | null>(
    checkoutStatus === "pending"
      ? "Payment confirmation is processing with Polar. Your updated plan will appear here in a few seconds."
      : checkoutStatus === "canceled"
        ? "Checkout was canceled before completion. No changes were made to your plan."
        : null
  );
  const [message, setMessage] = useState<string | null>(
    checkoutStatus === "verified" || checkoutStatus === "success"
      ? `Your ${PLAN_CATALOG[user.planSnapshot.tier].name} membership is now active.`
      : null
  );

  const planEntry = PLAN_CATALOG[user.planSnapshot.tier];
  const isPaid = user.planSnapshot.tier !== "free";
  const isPastDue = user.planSnapshot.status === "past_due";

  async function runPortalAction(
    action: "cancel" | "resume" | "downgrade_free" | "portal_session"
  ) {
    setBusy(true);
    setError(null);
    setPendingNotice(null);
    setMessage(null);
    try {
      const res = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        portalUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to update subscription status.");
        setBusy(false);
        return;
      }
      if (action === "portal_session" && data.portalUrl) {
        window.location.assign(data.portalUrl);
        return;
      }
      window.dispatchEvent(new Event("fga-auth-changed"));
      setMessage(
        action === "cancel"
          ? "Cancellation scheduled for period end. Your existing saved data remains intact."
          : action === "resume"
            ? "Auto-renewal resumed cleanly."
            : "Switched back to Free tier. Existing saved records remain preserved."
      );
      setBusy(false);
      router.refresh();
    } catch {
      setError("Network error updating subscription.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {message ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          <div className="flex items-start gap-2.5">
            <CheckCircleIcon size={16} className="mt-0.5 shrink-0" />
            <span>{message}</span>
          </div>
          {returnTo ? (
            <Link
              href={returnTo}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <span>Return to Program</span>
              <ArrowRightIcon size={13} />
            </Link>
          ) : null}
        </div>
      ) : null}

      {pendingNotice ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          <span>{pendingNotice}</span>
          {checkoutStatus === "pending" ? (
            <button
              type="button"
              onClick={() => router.refresh()}
              className="inline-flex shrink-0 items-center rounded-full border border-amber-400 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              Refresh Plan Status
            </button>
          ) : null}
        </div>
      ) : null}

      {isPastDue ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
        >
          <span>
            Your most recent subscription renewal is past due. Update your card in Polar Customer Portal to avoid losing access.
          </span>
          {subscription?.provider === "polar" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runPortalAction("portal_session")}
              className="inline-flex shrink-0 items-center rounded-full bg-[#b3743c] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9c612e] disabled:opacity-50"
            >
              Update Card on Polar
            </button>
          ) : null}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Current Membership Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
              Active Plan
            </p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <h2 className="text-2xl font-bold text-[#1f140e]">
                {planEntry.name}
              </h2>
              <span className="rounded-full border border-[#d6c5af] bg-[#faf6f0] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#5c371d]">
                {user.planSnapshot.status === "none"
                  ? "baseline"
                  : user.planSnapshot.status}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#594436]">
              {planEntry.tagline}
            </p>

            {subscription && isPaid ? (
              <dl className="mt-4 space-y-2 border-t border-[#f0e7da] pt-4 text-xs text-[#3f2d22]">
                <div className="flex justify-between">
                  <dt className="text-[#594436]">Billing Interval</dt>
                  <dd className="font-semibold capitalize">
                    {subscription.billingInterval ?? "monthly"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#594436]">Provider</dt>
                  <dd className="font-semibold capitalize">
                    {subscription.provider}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#594436]">
                    {subscription.cancelAtPeriodEnd
                      ? "Access Ends On"
                      : "Next Renewal Date"}
                  </dt>
                  <dd className="font-semibold">
                    {new Date(subscription.currentPeriodEnd).toLocaleDateString(
                      "en-US",
                      { month: "short", day: "numeric", year: "numeric" }
                    )}
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>

          <div className="mt-6 space-y-2.5 border-t border-[#f0e7da] pt-4">
            {selfServeBillingEnabled ? (
              <Link
                href="/grants/pricing"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
              >
                <span>{isPaid ? "Change / Upgrade Plan" : "Upgrade Plan"}</span>
                <ArrowRightIcon size={14} />
              </Link>
            ) : (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="inline-flex min-h-[40px] w-full cursor-not-allowed items-center justify-center rounded-full border border-[#d6c5af] bg-[#f3ece2] px-4 py-2 text-xs font-semibold text-[#6e5a49]"
                >
                  Online Upgrades Launching Soon
                </button>
                <p className="text-center text-[11px] text-[#594436]">
                  Need plan help?{" "}
                  <Link
                    href="/grants/pricing"
                    className="font-semibold text-[#5c371d] underline-offset-2 hover:underline"
                  >
                    View upcoming tiers
                  </Link>
                </p>
              </div>
            )}

            {isPaid ? (
              <div className="space-y-2">
                {subscription?.provider === "polar" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runPortalAction("portal_session")}
                    className="inline-flex min-h-[38px] w-full items-center justify-center rounded-full border border-[#cbb8a0] bg-[#faf6f0] px-3 py-2 text-xs font-semibold text-[#3f2d22] hover:border-[#b3743c] disabled:opacity-50"
                  >
                    Manage Invoices &amp; Card on Polar
                  </button>
                ) : null}
                <div className="grid grid-cols-2 gap-2">
                  {user.planSnapshot.cancelAtPeriodEnd ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runPortalAction("resume")}
                      className="rounded-full border border-[#cbb8a0] px-3 py-2 text-xs font-semibold text-[#3f2d22] hover:bg-[#faf6f0] disabled:opacity-50"
                    >
                      Resume Renewal
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runPortalAction("cancel")}
                      className="rounded-full border border-[#cbb8a0] px-3 py-2 text-xs font-semibold text-[#3f2d22] hover:bg-[#faf6f0] disabled:opacity-50"
                    >
                      Cancel at Period End
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runPortalAction("downgrade_free")}
                    className="rounded-full border border-[#e4d8c8] px-3 py-2 text-xs font-semibold text-[#594436] hover:bg-[#faf6f0] disabled:opacity-50"
                  >
                    Drop to Free
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Real-Time Usage Quotas */}
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1f140e]">
              Plan Quotas &amp; Monthly Allowance
            </h2>
            <span className="text-[11px] font-medium text-[#594436]">
              Window resets{" "}
              {new Date(user.usage.windowEndsAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <MeterRow
              label="Saved Application Pipeline Slots"
              used={user.usage.savedPipelineCount}
              max={entitlements.savedPipelineMax}
            />
            <MeterRow
              label="Saved Eligibility Calculator Checks"
              used={user.usage.savedCalculationsCount}
              max={entitlements.savedCalculationsMax}
            />
            <MeterRow
              label="Single-Grant Brief PDFs (Monthly)"
              used={user.usage.pdfBriefsUsedThisWindow}
              max={entitlements.pdfBriefsPerMonth}
            />
            <MeterRow
              label="Pipeline & Compare PDFs (Monthly)"
              used={
                user.usage.pdfReportsUsedThisWindow +
                user.usage.pdfComparesUsedThisWindow
              }
              max={entitlements.pdfReportsPerMonth}
            />
            <MeterRow
              label="Custom Missing-Grant Requests (Monthly)"
              used={user.usage.conciergeRequestsUsedThisWindow}
              max={entitlements.conciergeRequestsPerMonth}
            />
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-xl bg-[#faf6f0] p-3.5 text-xs text-[#594436]">
            <ShieldCheckIcon size={15} className="mt-0.5 shrink-0 text-[#8a572a]" />
            <span>
              <strong>Non-destructive downgrade rule:</strong> Dropping tiers
              never deletes your existing saved grants or eligibility checks—if
              saved items exceed the Free tier cap, existing records stay safely
              readable while new saves pause until upgraded.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
