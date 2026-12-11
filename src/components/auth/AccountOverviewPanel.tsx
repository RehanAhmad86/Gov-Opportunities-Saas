"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { getUsStateName, US_STATES_AND_DC } from "@/config/geography/us-states";
import { isAuthUserPaid } from "@/lib/auth/plan-status";
import type { AuthUserDTO } from "@/types/auth";

interface AccountOverviewPanelProps {
  user: AuthUserDTO;
  emailVerificationEnabled?: boolean;
}

const COMMON_US_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
];

const WORKSPACE_LINKS: Array<{
  href: string;
  label: string;
  hint: string;
}> = [
  {
    href: "/dashboard",
    label: "Dashboard",
    hint: "View your main member workspace overview",
  },
  {
    href: "/dashboard/pipeline",
    label: "Saved Grants",
    hint: "Track applications, notes, and closing dates",
  },
  {
    href: "/dashboard/calculators",
    label: "Saved Checks",
    hint: "Review your saved calculator results",
  },
  {
    href: "/dashboard/readiness",
    label: "Document Checklist",
    hint: "Organize required IDs and tax filings",
  },
  {
    href: "/grants/alerts",
    label: "Grant Alerts",
    hint: "Browse new deadlines and policy notices",
  },
  {
    href: "/dashboard/preferences",
    label: "Alert Settings",
    hint: "Choose email frequency, states, and topics",
  },
  {
    href: "/dashboard/exports",
    label: "PDF Exports",
    hint: "Download grant briefs and reports",
  },
  {
    href: "/dashboard/requests",
    label: "Grant Requests",
    hint: "Ask our team to add a missing program",
  },
];

export default function AccountOverviewPanel({
  user: initialUser,
  emailVerificationEnabled = false,
}: AccountOverviewPanelProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserDTO>(initialUser);
  const [fullName, setFullName] = useState(initialUser.fullName);
  const [phoneInput, setPhoneInput] = useState("");
  const [clearPhone, setClearPhone] = useState(false);
  const [homeState, setHomeState] = useState(initialUser.homeState);
  const [timezone, setTimezone] = useState(initialUser.timezone);
  const [editingProfile, setEditingProfile] = useState(false);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const isPaid = isAuthUserPaid(user);
  const displayTitle =
    user.fullName || user.displayName || user.email || "GrabGrant Member";
  const stateDisplay = user.homeState
    ? `${getUsStateName(user.homeState)} (${user.homeState})`
    : "Not set (All US)";

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusyAction("save-profile");
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const payload: Record<string, string> = {
        fullName,
        homeState,
        timezone,
      };
      if (clearPhone) {
        payload.phone = "";
      } else if (phoneInput.trim()) {
        payload.phone = phoneInput.trim();
      }

      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: AuthUserDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.user) {
        setErrorMsg(data.error || "Unable to update profile.");
      } else {
        setUser(data.user);
        setFullName(data.user.fullName);
        setHomeState(data.user.homeState);
        setTimezone(data.user.timezone);
        setPhoneInput("");
        setClearPhone(false);
        setEditingProfile(false);
        setStatusMsg("Profile updated.");
        window.dispatchEvent(new Event("fga-auth-changed"));
        router.refresh();
      }
    } catch {
      setErrorMsg("Network error while updating your profile.");
    } finally {
      setBusyAction(null);
    }
  }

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
    <div className="space-y-8">
      {statusMsg ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          {statusMsg}
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
          {errorMsg}
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Left: User Profile Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7da] pb-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#2b1d14] text-sm font-bold uppercase text-[#e7ba8c]">
                  {displayTitle.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
                    User Profile
                  </p>
                  <h2 className="truncate text-lg font-semibold text-[#1f140e]">
                    {displayTitle}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile((prev) => !prev);
                    setErrorMsg(null);
                  }}
                  className="rounded-full border border-[#cbb8a0] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#faf6f0]"
                >
                  {editingProfile ? "Cancel" : "Edit Profile"}
                </button>
                <Link
                  href="/dashboard/billing"
                  className="inline-flex items-center gap-1 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#5c371d] hover:border-[#b3743c]"
                >
                  <span>{user.planSnapshot.tier} tier</span>
                  <ArrowRightIcon size={12} />
                </Link>
              </div>
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prof-name"
                      className="block text-xs font-semibold text-[#3f2d22]"
                    >
                      Full Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      maxLength={80}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Add your name"
                      className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prof-state"
                      className="block text-xs font-semibold text-[#3f2d22]"
                    >
                      Home State / DC
                    </label>
                    <select
                      id="prof-state"
                      value={homeState}
                      onChange={(e) => setHomeState(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none"
                    >
                      <option value="">All US / Not set</option>
                      {US_STATES_AND_DC.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="prof-phone"
                        className="block text-xs font-semibold text-[#3f2d22]"
                      >
                        Phone Number
                      </label>
                      {user.phoneMasked && user.email ? (
                        <label className="flex items-center gap-1 text-[11px] text-[#6e5a49]">
                          <input
                            type="checkbox"
                            checked={clearPhone}
                            onChange={(e) => {
                              setClearPhone(e.target.checked);
                              if (e.target.checked) setPhoneInput("");
                            }}
                          />
                          <span>Remove ({user.phoneMasked})</span>
                        </label>
                      ) : null}
                    </div>
                    <input
                      id="prof-phone"
                      type="tel"
                      disabled={clearPhone}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder={
                        user.phoneMasked
                          ? `Current: ${user.phoneMasked}`
                          : "(512) 555-0199"
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prof-tz"
                      className="block text-xs font-semibold text-[#3f2d22]"
                    >
                      Timezone
                    </label>
                    <select
                      id="prof-tz"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none"
                    >
                      {!COMMON_US_TIMEZONES.includes(timezone) && timezone ? (
                        <option value={timezone}>{timezone}</option>
                      ) : null}
                      {COMMON_US_TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="rounded-full border border-[#d6c5af] px-4 py-1.5 text-xs font-semibold text-[#594436] hover:bg-[#faf6f0]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction === "save-profile"}
                    className="rounded-full bg-[#241811] px-5 py-1.5 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] disabled:opacity-60"
                  >
                    {busyAction === "save-profile" ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium text-[#6e5a49]">
                    Full Name
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-semibold text-[#1f140e]">
                    {user.fullName || "Not set"}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium text-[#6e5a49]">
                    Email Address
                  </dt>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#1f140e]">
                    <span className="truncate">
                      {user.email || "Not provided"}
                    </span>
                    {emailVerificationEnabled && user.email ? (
                      user.emailVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          <CheckCircleIcon size={10} />
                          Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResendVerify}
                          disabled={busyAction === "verify"}
                          className="rounded-full bg-[#efe1ce] px-2 py-0.5 text-[10px] font-semibold text-[#8a572a] hover:bg-[#e5d1b7] disabled:opacity-60"
                        >
                          {busyAction === "verify" ? "Sending..." : "Verify"}
                        </button>
                      )
                    ) : null}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium text-[#6e5a49]">
                    Phone Number
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1f140e]">
                    {user.phoneMasked || "Not added"}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium text-[#6e5a49]">
                    Home State
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-semibold text-[#1f140e]">
                    {stateDisplay}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium text-[#6e5a49]">
                    Timezone
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-semibold text-[#1f140e]">
                    {user.timezone}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium text-[#6e5a49]">
                    Member Since
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1f140e]">
                    {new Date(user.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>

        {/* Right: Membership & Account Actions */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-[#f0e7da] pb-3.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                <ShieldCheckIcon size={14} />
                <span>Membership</span>
              </span>
              <span className="rounded-full bg-[#faf6f0] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#5c371d]">
                {user.planSnapshot.tier}
              </span>
            </div>

            <div className="mt-3.5 space-y-2 rounded-xl border border-[#ece1d1] bg-[#faf6f0] px-3.5 py-3 text-xs text-[#3f2d22]">
              <div className="flex justify-between">
                <span>Saved grants</span>
                <strong>{user.usage.savedPipelineCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Saved calculator checks</span>
                <strong>{user.usage.savedCalculationsCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>PDF exports this month</span>
                <strong>
                  {user.usage.pdfBriefsUsedThisWindow +
                    user.usage.pdfReportsUsedThisWindow +
                    user.usage.pdfComparesUsedThisWindow}
                </strong>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <Link
              href={isPaid ? "/dashboard/billing" : "/grants/pricing?welcome=1"}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#241811] px-4 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
            >
              <span>{isPaid ? "Manage Billing" : "View Pricing Plans"}</span>
              <ArrowRightIcon size={12} />
            </Link>
            <button
              type="button"
              onClick={handleLogoutAll}
              disabled={busyAction === "logout-all"}
              className="w-full rounded-full border border-[#cbb8a0] px-4 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:bg-[#faf6f0] disabled:opacity-60"
            >
              {busyAction === "logout-all"
                ? "Revoking Sessions..."
                : "Sign Out All Devices"}
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Tools Section */}
      <section aria-labelledby="account-tools-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="account-tools-heading"
              className="text-base font-semibold text-[#1f140e]"
            >
              Your Tools
            </h2>
            <p className="text-xs text-[#594436]">
              Open any saved tool, document checklist, or alert setting from one place.
            </p>
          </div>
          <Link
            href="/dashboard/billing"
            className="text-xs font-semibold text-[#8a572a] hover:underline"
          >
            Plan Quotas &amp; Billing →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {WORKSPACE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 transition-colors hover:border-[#b3743c]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1f140e] group-hover:text-[#8a572a]">
                    {item.label}
                  </span>
                  <ArrowRightIcon
                    size={14}
                    className="shrink-0 text-[#8a572a] transition-transform group-hover:translate-x-0.5"
                  />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#594436]">
                  {item.hint}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {user.role === "admin" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              href="/admin"
              className="flex items-center justify-between rounded-2xl border border-[#b3743c] bg-[#faf6f0] px-4 py-3.5 text-sm font-semibold text-[#8a572a] transition-colors hover:bg-[#f3ede2]"
            >
              <span>Admin Console</span>
              <ArrowRightIcon size={14} />
            </Link>
            <Link
              href="/admin/requests"
              className="flex items-center justify-between rounded-2xl border border-[#b3743c] bg-[#faf6f0] px-4 py-3.5 text-sm font-semibold text-[#8a572a] transition-colors hover:bg-[#f3ede2]"
            >
              <span>Admin Requests Queue</span>
              <ArrowRightIcon size={14} />
            </Link>
          </div>
        ) : null}
      </section>
    </div>
  );
}
