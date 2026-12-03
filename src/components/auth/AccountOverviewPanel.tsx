"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type { AuthUserDTO } from "@/types/auth";

interface AccountOverviewPanelProps {
  user: AuthUserDTO;
}

export default function AccountOverviewPanel({
  user,
}: AccountOverviewPanelProps) {
  const router = useRouter();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  async function handleResendVerify() {
    setBusyAction("verify");
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resend" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Unable to send verification link.");
      } else {
        setStatusMsg(data.message || "Verification email sent.");
      }
    } catch {
      setErrorMsg("Network error while sending verification email.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLogoutAll() {
    setBusyAction("logout-all");
    setErrorMsg(null);
    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
      window.dispatchEvent(new Event("fga-auth-changed"));
      router.push("/login");
      router.refresh();
    } catch {
      setErrorMsg("Unable to revoke sessions right now.");
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      {statusMsg ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {statusMsg}
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {errorMsg}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Identity & Contact Verification */}
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                Account Profile
              </p>
              <h2 className="mt-1 text-xl font-semibold text-[#1f140e]">
                {user.fullName}
              </h2>
            </div>
            <Link
              href="/dashboard/billing"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5c371d] hover:border-[#b3743c]"
            >
              <span>{user.planSnapshot.tier} tier</span>
              <ArrowRightIcon size={12} />
            </Link>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-[#f0e7da] pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[#594436]">Email</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-medium text-[#1f140e]">
                <span>{user.email || "Not provided"}</span>
                {user.email ? (
                  user.emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <CheckCircleIcon size={11} />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendVerify}
                      disabled={busyAction === "verify"}
                      className="rounded-full bg-[#f7efe3] px-2.5 py-0.5 text-[11px] font-semibold text-[#8a572a] hover:bg-[#efe1ce] disabled:opacity-60"
                    >
                      {busyAction === "verify"
                        ? "Sending..."
                        : "Verify Email"}
                    </button>
                  )
                ) : null}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-[#594436]">Phone</dt>
              <dd className="mt-0.5 font-medium text-[#1f140e]">
                {user.phoneMasked || "Not provided"}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-[#594436]">
                Home State / Timezone
              </dt>
              <dd className="mt-0.5 font-medium text-[#1f140e]">
                {user.homeState || "All US"} · {user.timezone}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-[#594436]">
                Member Since
              </dt>
              <dd className="mt-0.5 font-medium text-[#1f140e]">
                {new Date(user.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </dd>
            </div>
          </dl>
        </div>

        {/* Security & Plan Status Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
              <ShieldCheckIcon size={14} />
              <span>Security &amp; Session</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#594436]">
              Your account uses HTTP-only revocable sessions backed by MongoDB
              with rate-limit lockout protection.
            </p>
            <div className="mt-4 space-y-1.5 rounded-xl bg-[#faf6f0] p-3 text-xs text-[#3f2d22]">
              <div className="flex justify-between">
                <span>Saved pipeline items:</span>
                <strong>{user.usage.savedPipelineCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Saved checks:</span>
                <strong>{user.usage.savedCalculationsCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>PDF exports (period):</span>
                <strong>
                  {user.usage.pdfBriefsUsedThisWindow +
                    user.usage.pdfReportsUsedThisWindow +
                    user.usage.pdfComparesUsedThisWindow}
                </strong>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-[#f0e7da] pt-4">
            <button
              type="button"
              onClick={handleLogoutAll}
              disabled={busyAction === "logout-all"}
              className="w-full rounded-full border border-[#cbb8a0] px-4 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:bg-[#faf6f0] disabled:opacity-60"
            >
              {busyAction === "logout-all"
                ? "Revoking Sessions..."
                : "Sign Out of All Devices"}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Workspace Links */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/dashboard/pipeline"
          className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 text-sm font-semibold text-[#1f140e] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
        >
          <span>My Pipeline &amp; Appeals</span>
          <ArrowRightIcon size={15} />
        </Link>
        <Link
          href="/dashboard/calculators"
          className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 text-sm font-semibold text-[#1f140e] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
        >
          <span>Saved Checks &amp; Stacking</span>
          <ArrowRightIcon size={15} />
        </Link>
        <Link
          href="/dashboard/readiness"
          className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 text-sm font-semibold text-[#1f140e] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
        >
          <span>Doc Readiness &amp; SAM UEI</span>
          <ArrowRightIcon size={15} />
        </Link>
        <Link
          href="/dashboard/preferences"
          className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 text-sm font-semibold text-[#1f140e] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
        >
          <span>Alert Preferences &amp; Calendar</span>
          <ArrowRightIcon size={15} />
        </Link>
        <Link
          href="/dashboard/exports"
          className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 text-sm font-semibold text-[#1f140e] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
        >
          <span>PDF Exports &amp; Audit Log</span>
          <ArrowRightIcon size={15} />
        </Link>
        <Link
          href="/dashboard/requests"
          className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 text-sm font-semibold text-[#1f140e] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
        >
          <span>Custom Aid Requests</span>
          <ArrowRightIcon size={15} />
        </Link>
        {user.role === "admin" ? (
          <Link
            href="/admin/requests"
            className="flex items-center justify-between rounded-2xl border border-[#b3743c] bg-[#faf6f0] p-4 text-sm font-semibold text-[#8a572a] transition-colors hover:bg-[#f3ede2]"
          >
            <span>Admin Concierge Queue</span>
            <ArrowRightIcon size={15} />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
