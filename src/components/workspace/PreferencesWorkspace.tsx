"use client";

import Link from "next/link";
import { useState } from "react";
import type { PlanEntitlements } from "@/config/billing/plan-entitlements";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type { ApplicantTrack, DigestFrequency } from "@/models/UserPreference";
import type { AuthUserDTO } from "@/types/auth";
import type { AudienceType } from "@/types/ingestion";
import type { AlertMatchPreviewDTO, UserPreferenceDTO } from "@/types/preferences";

interface PreferencesWorkspaceProps {
  user: AuthUserDTO;
  initialPreference: UserPreferenceDTO;
  initialPreview: AlertMatchPreviewDTO;
  entitlements: PlanEntitlements;
  emailVerificationEnabled?: boolean;
}

const AUDIENCE_CHOICES: Array<{ id: AudienceType; label: string }> = [
  { id: "family", label: "Families" },
  { id: "individual", label: "Individuals" },
  { id: "student", label: "Students" },
  { id: "senior", label: "Seniors (60+/65+)" },
  { id: "veteran", label: "Veterans" },
  { id: "disability", label: "Disability" },
  { id: "homeowner", label: "Homeowners" },
  { id: "business", label: "Small Business" },
  { id: "nonprofit", label: "501(c)(3) Nonprofits" },
  { id: "farmer", label: "Farmers & Rural" },
];

const APPLICANT_TRACK_OPTIONS: Array<{ id: ApplicantTrack; label: string }> = [
  { id: "", label: "General / Mixed" },
  { id: "household", label: "Everyday Household" },
  { id: "student", label: "Student & Career Training" },
  { id: "senior", label: "Senior & Retirement" },
  { id: "veteran_disability", label: "Veteran & Disability" },
  { id: "small_business", label: "Small Business" },
  { id: "nonprofit", label: "Nonprofit / NGO" },
  { id: "disaster", label: "Disaster Recovery" },
];

const FREQUENCY_META: Array<{
  id: DigestFrequency;
  label: string;
  minCadenceRank: number;
}> = [
  { id: "paused", label: "Paused (Save profile only)", minCadenceRank: 0 },
  { id: "monthly", label: "Monthly Digest (Free+)", minCadenceRank: 1 },
  { id: "weekly", label: "Weekly Digest (Basic+)", minCadenceRank: 2 },
  { id: "daily", label: "Daily Deadline Alerts (Pro+)", minCadenceRank: 3 },
  {
    id: "realtime",
    label: "Priority Real-Time Alerts (Premium)",
    minCadenceRank: 4,
  },
];

function getCadenceRank(cadence: PlanEntitlements["emailDigestCadence"]): number {
  switch (cadence) {
    case "monthly":
      return 1;
    case "weekly":
      return 2;
    case "daily":
      return 3;
    case "realtime":
      return 4;
    default:
      return 0;
  }
}

export default function PreferencesWorkspace({
  user,
  initialPreference,
  initialPreview,
  entitlements,
  emailVerificationEnabled = false,
}: PreferencesWorkspaceProps) {
  const [pref, setPref] = useState<UserPreferenceDTO>(initialPreference);
  const [preview, setPreview] = useState<AlertMatchPreviewDTO>(initialPreview);
  const [saving, setSaving] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [sendNowBusy, setSendNowBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [calEnabled, setCalEnabled] = useState(user.calendarFeedEnabled);
  const [calFeedUrl, setCalFeedUrl] = useState<string | null>(null);
  const [calBusy, setCalBusy] = useState(false);

  const myCadenceRank = getCadenceRank(entitlements.emailDigestCadence);
  const maxCats = entitlements.preferenceCategoriesMax;
  const savedFreqMeta = FREQUENCY_META.find((f) => f.id === pref.digestFrequency);
  const hasDowngradedLimitsConflict =
    pref.categoryCodes.length > maxCats ||
    Boolean(savedFreqMeta && savedFreqMeta.minCadenceRank > myCadenceRank);

  function buildPayloadFromState() {
    return {
      primaryState: pref.primaryState,
      additionalStates: pref.additionalStates,
      county: pref.county,
      zip: pref.zip,
      includeNationalFederal: pref.includeNationalFederal,
      includeRfpMatches: pref.includeRfpMatches,
      categoryCodes: pref.categoryCodes,
      entityTypes: pref.entityTypes,
      applicantTrack: pref.applicantTrack,
      grantsOnly: pref.grantsOnly,
      govOnly: pref.govOnly,
      minAwardUsd: pref.minAwardUsd,
      emailEnabled: pref.emailEnabled,
      digestFrequency: pref.digestFrequency,
      preferredSendHourLocal: pref.preferredSendHourLocal,
      notifyNewMatchingGrants: pref.notifyNewMatchingGrants,
      notifyDeadlineDaysBefore: pref.notifyDeadlineDaysBefore,
      notifyPolicyChanges: pref.notifyPolicyChanges,
      notifyRuleUpdates: pref.notifyRuleUpdates,
    };
  }

  function trimToFitPlan() {
    setErrorMsg(null);
    const maxAllowedFreq: DigestFrequency =
      myCadenceRank >= 4
        ? "realtime"
        : myCadenceRank === 3
          ? "daily"
          : myCadenceRank === 2
            ? "weekly"
            : myCadenceRank === 1
              ? "monthly"
              : "paused";

    setPref((prev) => {
      const currentRank =
        FREQUENCY_META.find((f) => f.id === prev.digestFrequency)
          ?.minCadenceRank ?? 0;
      return {
        ...prev,
        categoryCodes: prev.categoryCodes.slice(0, maxCats),
        digestFrequency:
          currentRank > myCadenceRank ? maxAllowedFreq : prev.digestFrequency,
      };
    });
    setStatusMsg("Adjusted selected categories & frequency to match your active plan—click Save to persist.");
  }

  function addAdditionalState(code: string) {
    if (!code || code === pref.primaryState) return;
    setPref((prev) => {
      if (prev.additionalStates.includes(code) || prev.additionalStates.length >= 10) {
        return prev;
      }
      return { ...prev, additionalStates: [...prev.additionalStates, code] };
    });
  }

  function removeAdditionalState(code: string) {
    setPref((prev) => ({
      ...prev,
      additionalStates: prev.additionalStates.filter((s) => s !== code),
    }));
  }

  function toggleCategory(code: string) {
    setErrorMsg(null);
    setPref((prev) => {
      const exists = prev.categoryCodes.includes(code);
      if (exists) {
        return {
          ...prev,
          categoryCodes: prev.categoryCodes.filter((c) => c !== code),
        };
      }
      if (prev.categoryCodes.length >= maxCats) {
        setErrorMsg(
          `Your ${user.planSnapshot.tier.toUpperCase()} tier allows up to ${maxCats} alert categories.`
        );
        return prev;
      }
      return { ...prev, categoryCodes: [...prev.categoryCodes, code] };
    });
  }

  function toggleAudience(aud: AudienceType) {
    setPref((prev) => {
      const exists = prev.entityTypes.includes(aud);
      return {
        ...prev,
        entityTypes: exists
          ? prev.entityTypes.filter((a) => a !== aud)
          : [...prev.entityTypes, aud],
      };
    });
  }

  function toggleDeadlineWindow(day: number) {
    setPref((prev) => {
      const exists = prev.notifyDeadlineDaysBefore.includes(day);
      const next = exists
        ? prev.notifyDeadlineDaysBefore.filter((d) => d !== day)
        : [...prev.notifyDeadlineDaysBefore, day];
      return {
        ...prev,
        notifyDeadlineDaysBefore: next.length > 0 ? next : [day],
      };
    });
  }

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/workspace/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayloadFromState()),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        preference?: UserPreferenceDTO;
        preview?: AlertMatchPreviewDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.preference) {
        setErrorMsg(data.error || "Unable to save preferences.");
        setSaving(false);
        return;
      }

      setPref(data.preference);
      if (data.preview) setPreview(data.preview);
      setStatusMsg("Preferences and alert settings saved cleanly.");
      setSaving(false);
    } catch {
      setErrorMsg("Network error saving preferences.");
      setSaving(false);
    }
  }

  async function refreshPreviewOnly() {
    setPreviewLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/workspace/preferences/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayloadFromState()),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        preview?: AlertMatchPreviewDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.preview) {
        setErrorMsg(data.error || "Unable to preview matches for those filter values.");
        return;
      }
      setPreview(data.preview);
    } catch {
      setErrorMsg("Network error refreshing live match preview.");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function sendInstantUpdateNow() {
    setSendNowBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/workspace/preferences/send-now", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayloadFromState()),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        matchingOpportunitiesCount?: number;
        matchingRfpsCount?: number;
        policyAlertsCount?: number;
        preference?: UserPreferenceDTO;
        preview?: AlertMatchPreviewDTO;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Unable to send email update right now.");
        setSendNowBusy(false);
        return;
      }
      if (data.preference) setPref(data.preference);
      if (data.preview) setPreview(data.preview);
      setStatusMsg(
        `Preferences saved and instant update emailed (${data.matchingOpportunitiesCount ?? 0} grant matches${data.matchingRfpsCount ? `, ${data.matchingRfpsCount} RFPs` : ""}).`
      );
    } catch {
      setErrorMsg("Network error sending instant update.");
    } finally {
      setSendNowBusy(false);
    }
  }

  async function deletePreset(id: string) {
    const res = await fetch(
      `/api/workspace/preferences/presets?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as {
      ok?: boolean;
      preference?: UserPreferenceDTO;
    };
    if (res.ok && data.ok && data.preference) {
      setPref(data.preference);
    }
  }

  async function handleCalendarAction(
    action: "enable_or_rotate" | "disable"
  ) {
    setCalBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/workspace/calendar-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        enabled?: boolean;
        feedUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Unable to update calendar feed.");
        setCalBusy(false);
        return;
      }
      setCalEnabled(Boolean(data.enabled));
      setCalFeedUrl(data.feedUrl ?? null);
      window.dispatchEvent(new Event("fga-auth-changed"));
      setCalBusy(false);
    } catch {
      setErrorMsg("Network error updating calendar feed.");
      setCalBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {statusMsg ? (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          <CheckCircleIcon size={16} className="mt-0.5 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      {!user.email || (emailVerificationEnabled && !user.emailVerified) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <span>
            {!user.email
              ? "Add an email address on your account before enabling automated grant digest emails."
              : "Verify your email address so GrabGrant can deliver scheduled grant alerts & deadline warnings."}
          </span>
          <Link
            href="/account"
            className="font-semibold text-[#8a572a] underline"
          >
            {!user.email ? "Open Account Settings →" : "Open Account Verification →"}
          </Link>
        </div>
      ) : null}

      {hasDowngradedLimitsConflict ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <span>
            Your saved profile uses more categories ({pref.categoryCodes.length}) or a higher frequency than your current{" "}
            <strong className="uppercase">{user.planSnapshot.tier}</strong> plan allows ({maxCats} max).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={trimToFitPlan}
              className="rounded-full bg-[#231710] px-3.5 py-1.5 font-semibold text-white hover:bg-[#3c291d]"
            >
              Trim to Fit Plan
            </button>
            <Link
              href="/grants/pricing"
              className="font-semibold text-[#8a572a] underline"
            >
              Upgrade Plan →
            </Link>
          </div>
        </div>
      ) : null}

      <form
        onSubmit={savePreferences}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Left Configuration Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Geography & Filters */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
            <h2 className="text-base font-semibold text-[#1f140e]">
              1. Location &amp; Matching Profile
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="pref-state"
                  className="block text-xs font-semibold text-[#3f2d22]"
                >
                  Primary State / DC
                </label>
                <select
                  id="pref-state"
                  value={pref.primaryState}
                  onChange={(e) =>
                    setPref((p) => ({ ...p, primaryState: e.target.value }))
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
                >
                  <option value="">All US / Nationwide</option>
                  {US_STATES_AND_DC.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pref-zip"
                  className="block text-xs font-semibold text-[#3f2d22]"
                >
                  ZIP Code (Optional)
                </label>
                <input
                  id="pref-zip"
                  type="text"
                  maxLength={10}
                  value={pref.zip}
                  onChange={(e) =>
                    setPref((p) => ({ ...p, zip: e.target.value }))
                  }
                  placeholder="78701"
                  className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
                />
              </div>

              <div>
                <label
                  htmlFor="pref-track"
                  className="block text-xs font-semibold text-[#3f2d22]"
                >
                  Applicant Track
                </label>
                <select
                  id="pref-track"
                  value={pref.applicantTrack}
                  onChange={(e) =>
                    setPref((p) => ({
                      ...p,
                      applicantTrack: e.target.value as ApplicantTrack,
                    }))
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
                >
                  {APPLICANT_TRACK_OPTIONS.map((t) => (
                    <option key={t.id || "general"} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pref-add-state"
                  className="block text-xs font-semibold text-[#3f2d22]"
                >
                  Additional States (Optional, up to 10)
                </label>
                <select
                  id="pref-add-state"
                  value=""
                  onChange={(e) => addAdditionalState(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
                >
                  <option value="">+ Add another state...</option>
                  {US_STATES_AND_DC.filter(
                    (st) =>
                      st.code !== pref.primaryState &&
                      !pref.additionalStates.includes(st.code)
                  ).map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  ))}
                </select>
                {pref.additionalStates.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {pref.additionalStates.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => removeAdditionalState(st)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d] hover:border-[#b3743c]"
                      >
                        <span>{st}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="pref-min-award"
                  className="block text-xs font-semibold text-[#3f2d22]"
                >
                  Minimum Award Amount ($ USD, Optional)
                </label>
                <input
                  id="pref-min-award"
                  type="number"
                  min={0}
                  step={500}
                  value={pref.minAwardUsd ?? ""}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    const parsed = val === "" ? null : Number(val);
                    setPref((p) => ({
                      ...p,
                      minAwardUsd:
                        parsed !== null && Number.isFinite(parsed) && parsed >= 0
                          ? parsed
                          : null,
                    }));
                  }}
                  placeholder="Any amount (leave blank for all)"
                  className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-[#3f2d22]">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.includeNationalFederal}
                  onChange={(e) =>
                    setPref((p) => ({
                      ...p,
                      includeNationalFederal: e.target.checked,
                    }))
                  }
                />
                <span>Include Nationwide Federal Programs</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.grantsOnly}
                  onChange={(e) =>
                    setPref((p) => ({ ...p, grantsOnly: e.target.checked }))
                  }
                />
                <span>Grants &amp; Aid Only (Exclude Repayable Loans)</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.govOnly}
                  onChange={(e) =>
                    setPref((p) => ({ ...p, govOnly: e.target.checked }))
                  }
                />
                <span>Official Government Sources Only</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.includeRfpMatches}
                  onChange={(e) =>
                    setPref((p) => ({ ...p, includeRfpMatches: e.target.checked }))
                  }
                />
                <span>Include Open Federal RFPs (SAM.gov)</span>
              </label>
            </div>

            <div className="mt-4 border-t border-[#f0e7da] pt-4">
              <p className="text-xs font-semibold text-[#3f2d22]">
                Household / Organization Tags
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {AUDIENCE_CHOICES.map((aud) => {
                  const active = pref.entityTypes.includes(aud.id);
                  return (
                    <button
                      key={aud.id}
                      type="button"
                      onClick={() => toggleAudience(aud.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border-[#b3743c] bg-[#2b1d14] text-[#fbf7f2]"
                          : "border-[#d6c5af] bg-[#faf6f0] text-[#3f2d22] hover:border-[#b3743c]"
                      }`}
                    >
                      {aud.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Category Subscriptions */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1f140e]">
                2. Categories to Follow ({pref.categoryCodes.length} / {maxCats})
              </h2>
              {maxCats < CATEGORY_REGISTRY.length ? (
                <Link
                  href="/grants/pricing"
                  className="text-xs font-semibold text-[#8a572a] hover:underline"
                >
                  Unlock all categories on Professional →
                </Link>
              ) : null}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {CATEGORY_REGISTRY.map((cat) => {
                const selected = pref.categoryCodes.includes(cat.code);
                return (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => toggleCategory(cat.code)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      selected
                        ? "border-[#b3743c] bg-[#f7efe3] text-[#1f140e]"
                        : "border-[#e4d8c8] bg-[#faf6f0] text-[#594436] hover:border-[#cbb8a0]"
                    }`}
                  >
                    <span className="truncate">{cat.title}</span>
                    {selected ? (
                      <CheckCircleIcon
                        size={14}
                        className="shrink-0 text-[#8a572a]"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Email Cadence & Deadlines */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1f140e]">
                3. Email Alert Timing &amp; Triggers
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1f140e]">
                <input
                  type="checkbox"
                  checked={pref.emailEnabled}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setPref((p) => {
                      let nextFreq = p.digestFrequency;
                      if (enabled && nextFreq === "paused") {
                        nextFreq =
                          myCadenceRank >= 4
                            ? "realtime"
                            : myCadenceRank === 3
                              ? "daily"
                              : myCadenceRank === 2
                                ? "weekly"
                                : "monthly";
                      }
                      return { ...p, emailEnabled: enabled, digestFrequency: nextFreq };
                    });
                  }}
                />
                <span>Enable Scheduled Digest Emails</span>
              </label>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pref-freq"
                  className="block text-xs font-semibold text-[#3f2d22]"
                >
                  Digest Frequency
                </label>
                <select
                  id="pref-freq"
                  value={pref.digestFrequency}
                  onChange={(e) => {
                    const nextFreq = e.target.value as DigestFrequency;
                    setPref((p) => ({
                      ...p,
                      digestFrequency: nextFreq,
                      emailEnabled: nextFreq === "paused" ? false : p.emailEnabled,
                    }));
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
                >
                  {FREQUENCY_META.map((f) => (
                    <option
                      key={f.id}
                      value={f.id}
                      disabled={f.minCadenceRank > myCadenceRank}
                    >
                      {f.label}
                      {f.minCadenceRank > myCadenceRank ? " — Upgrade Required" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#3f2d22]">
                  Near-Deadline Trigger Windows
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[30, 14, 7, 3].map((d) => {
                    const active = pref.notifyDeadlineDaysBefore.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => toggleDeadlineWindow(d)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          active
                            ? "border-[#b3743c] bg-[#b3743c] text-[#ffffff]"
                            : "border-[#d6c5af] bg-[#faf6f0] text-[#594436]"
                        }`}
                      >
                        {d}d before close
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#3f2d22]">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.notifyNewMatchingGrants}
                  onChange={(e) =>
                    setPref((p) => ({
                      ...p,
                      notifyNewMatchingGrants: e.target.checked,
                    }))
                  }
                />
                <span>New Grants Matching Profile</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.notifyPolicyChanges}
                  onChange={(e) =>
                    setPref((p) => ({
                      ...p,
                      notifyPolicyChanges: e.target.checked,
                    }))
                  }
                />
                <span>Federal Register Rule Alerts</span>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#f0e7da] pt-4">
              <button
                type="submit"
                disabled={saving || sendNowBusy}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#b3743c] px-6 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e] disabled:opacity-60"
              >
                <span>{saving ? "Saving..." : "Save Alert Preferences"}</span>
                <ArrowRightIcon size={14} />
              </button>

              <button
                type="button"
                disabled={previewLoading || sendNowBusy}
                onClick={() => void refreshPreviewOnly()}
                className="inline-flex min-h-[42px] items-center rounded-full border border-[#cbb8a0] px-4 py-2 text-xs font-semibold text-[#3f2d22] hover:bg-[#faf6f0] disabled:opacity-60"
              >
                {previewLoading ? "Checking Matches..." : "Refresh Match Preview"}
              </button>

              <button
                type="button"
                disabled={sendNowBusy || saving}
                onClick={() => void sendInstantUpdateNow()}
                className="inline-flex min-h-[42px] items-center rounded-full border border-[#5c371d] bg-[#231710] px-4 py-2 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d] disabled:opacity-60"
              >
                {sendNowBusy ? "Sending Email..." : "Email My Matches Now"}
              </button>
            </div>
          </div>
        </div>

        {/* Right Live Preview, Presets & .ics Feed Column */}
        <div className="space-y-6 lg:col-span-4">
          {/* Live Match Preview */}
          <div className="rounded-2xl border border-[#d6c5af] bg-[#231710] p-5 text-[#fbf7f2]">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
              <AlertCircleIcon size={14} />
              <span>Live Alert Match Preview</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#2f2016] p-3 text-center sm:grid-cols-4">
              <div>
                <p className="text-lg font-bold text-[#fbf7f2]">
                  {preview.matchingOpportunitiesCount}
                </p>
                <p className="text-[10px] text-[#decbb7]">Grants</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#e7ba8c]">
                  {preview.upcomingDeadlinesCount}
                </p>
                <p className="text-[10px] text-[#decbb7]">Closing Soon</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#fbf7f2]">
                  {preview.policyAlertsCount}
                </p>
                <p className="text-[10px] text-[#decbb7]">Rule Alerts</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#e7ba8c]">
                  {preview.matchingRfpsCount}
                </p>
                <p className="text-[10px] text-[#decbb7]">Open RFPs</p>
              </div>
            </div>

            {preview.sampleOpportunities.length > 0 ? (
              <ul className="mt-4 space-y-2 border-t border-[#442e20] pt-3 text-xs">
                {preview.sampleOpportunities.slice(0, 4).map((o) => (
                  <li key={o.id} className="rounded-lg bg-[#2f2016] p-2.5">
                    <Link
                      href={`/grants/${o.slug}`}
                      className="font-semibold text-[#fbf7f2] hover:text-[#e7ba8c] hover:underline"
                    >
                      {o.title}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-[#decbb7]">
                      {o.isLoanNotGrant ? "Loan" : "Grant / Aid"}
                      {o.closeDate
                        ? ` · Closes ${new Date(o.closeDate).toLocaleDateString("en-US")}`
                        : " · Ongoing"}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}

            {preview.sampleRfps.length > 0 ? (
              <ul className="mt-3 space-y-2 border-t border-[#442e20] pt-3 text-xs">
                {preview.sampleRfps.slice(0, 2).map((r) => (
                  <li key={r.slug} className="rounded-lg bg-[#2f2016] p-2.5">
                    <Link
                      href={`/rfps/${r.slug}`}
                      className="font-semibold text-[#e7ba8c] hover:underline"
                    >
                      {r.title}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-[#decbb7]">
                      SAM.gov RFP{r.popState ? ` · ${r.popState}` : ""}
                      {r.responseDeadline
                        ? ` · Due ${new Date(r.responseDeadline).toLocaleDateString("en-US")}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}

            <Link
              href={`/grants/finder?${new URLSearchParams({
                ...(pref.primaryState ? { state: pref.primaryState } : {}),
                ...(pref.grantsOnly ? { grantsOnly: "true" } : {}),
                ...(pref.govOnly ? { govOnly: "true" } : {}),
              }).toString()}`}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
            >
              <span>Open Matches in Aid Finder</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Private .ics Calendar Feed */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
              <CalendarIcon size={14} />
              <span>Private .ics Calendar Feed</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#594436]">
              Subscribe in Google Calendar, Apple Calendar, or Outlook to auto-sync
              closing dates matching your preferences.
            </p>

            {entitlements.icsFeedMode !== "live_feed" ? (
              <div className="mt-4 rounded-xl bg-[#faf6f0] p-3 text-xs text-[#594436]">
                Available on <strong>Professional</strong> &amp;{" "}
                <strong>Premium</strong> plans.{" "}
                <Link href="/grants/pricing" className="font-semibold text-[#8a572a] underline">
                  Compare plans →
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {calFeedUrl ? (
                  <div className="rounded-xl border border-[#d6c5af] bg-[#faf6f0] p-2.5">
                    <p className="text-[11px] font-semibold text-[#8a572a]">
                      Copy this secret URL now (shown once for security):
                    </p>
                    <input
                      type="text"
                      readOnly
                      value={calFeedUrl}
                      onFocus={(e) => e.target.select()}
                      className="mt-1 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1.5 font-mono text-[11px] text-[#1f140e]"
                    />
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={calBusy}
                    onClick={() => void handleCalendarAction("enable_or_rotate")}
                    className="rounded-full bg-[#231710] px-4 py-2 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d] disabled:opacity-50"
                  >
                    {calEnabled ? "Rotate Secret Feed URL" : "Generate .ics Feed URL"}
                  </button>
                  {calEnabled ? (
                    <button
                      type="button"
                      disabled={calBusy}
                      onClick={() => void handleCalendarAction("disable")}
                      className="rounded-full border border-[#cbb8a0] px-3 py-2 text-xs font-semibold text-[#594436] hover:bg-[#faf6f0]"
                    >
                      Disable
                    </button>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          {/* Saved Finder Filter Presets */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                <ShieldCheckIcon size={14} />
                <span>Saved Finder Presets</span>
              </div>
              <span className="text-[11px] font-mono text-[#594436]">
                {pref.savedFinderPresets.length} /{" "}
                {entitlements.savedPresetsMax === -1
                  ? "∞"
                  : entitlements.savedPresetsMax}
              </span>
            </div>

            {pref.savedFinderPresets.length === 0 ? (
              <p className="mt-2.5 text-xs text-[#594436]">
                No saved presets yet. Click &ldquo;Save Search Preset&rdquo; inside{" "}
                <Link href="/grants/finder" className="font-semibold text-[#8a572a] underline">
                  Aid Matcher
                </Link>{" "}
                to bookmark filter sets.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {pref.savedFinderPresets.map((pr) => {
                  const qs = new URLSearchParams();
                  if (pr.q) qs.set("q", pr.q);
                  if (pr.state) qs.set("state", pr.state);
                  if (pr.goal !== "all") qs.set("goal", pr.goal);
                  if (pr.audience) qs.set("audience", pr.audience);
                  if (pr.level) qs.set("level", pr.level);
                  if (pr.grantsOnly) qs.set("grantsOnly", "true");
                  if (pr.govOnly) qs.set("govOnly", "true");

                  return (
                    <li
                      key={pr.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs"
                    >
                      <Link
                        href={`/grants/finder?${qs.toString()}`}
                        className="truncate font-semibold text-[#1f140e] hover:text-[#8a572a] hover:underline"
                      >
                        {pr.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => void deletePreset(pr.id)}
                        className="shrink-0 text-[11px] font-semibold text-[#8a572a] hover:underline"
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
