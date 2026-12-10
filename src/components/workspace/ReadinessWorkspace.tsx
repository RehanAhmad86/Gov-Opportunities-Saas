"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import type { ReadinessStatus } from "@/models/DocumentReadiness";
import type { DocumentReadinessDTO } from "@/types/workspace";

interface ReadinessWorkspaceProps {
  initialItems: DocumentReadinessDTO[];
  accessLevel: "none" | "household" | "household_and_track_b";
}

function checkGrantsGovFilenameLocal(raw: string): {
  valid: boolean;
  issues: string[];
  suggested: string;
} {
  const trimmed = raw.trim();
  const issues: string[] = [];
  if (!trimmed) issues.push("Enter a PDF filename to validate.");
  if (trimmed.length >= 50) {
    issues.push(`Too long (${trimmed.length} chars) — must be < 50 characters.`);
  }
  if (/\s/.test(trimmed)) issues.push("Spaces are disallowed on Grants.gov.");
  if (/[^A-Za-z0-9._-]/.test(trimmed)) {
    issues.push("Use only A–Z, a–z, 0–9, dots, hyphens, or underscores.");
  }
  if (trimmed && !/\.pdf$/i.test(trimmed)) {
    issues.push("Should end with .pdf extension.");
  }
  const cleanBase = trimmed
    .replace(/\s+/g, "_")
    .replace(/[^A-Za-z0-9._-]/g, "")
    .slice(0, 44);
  const suggested = cleanBase.toLowerCase().endsWith(".pdf")
    ? cleanBase
    : `${cleanBase.replace(/\.+$/, "") || "narrative_attachment"}.pdf`;

  return { valid: issues.length === 0 && Boolean(trimmed), issues, suggested };
}

export default function ReadinessWorkspace({
  initialItems,
  accessLevel,
}: ReadinessWorkspaceProps) {
  const [items, setItems] = useState<DocumentReadinessDTO[]>(initialItems);
  const [filenameInput, setFilenameInput] = useState("Project Narrative (Final v2)!.pdf");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (accessLevel === "none") {
    return (
      <div className="rounded-2xl border border-[#b3743c]/40 bg-[#2b1d14] p-7 text-[#fbf7f2]">
        <h2 className="text-xl font-semibold">
          Document Freshness &amp; Track B Readiness Requires Basic ($19)+
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-[#decbb7]">
          Track 30-day paystub freshness, ID &amp; lease readiness, and on Premium
          manage your organization&rsquo;s Track B SAM.gov UEI expiry +
          Grants.gov filename validator—without ever uploading raw SSNs or tax
          returns.
        </p>
        <Link
          href="/grants/pricing"
          className="mt-4 inline-flex rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
        >
          Compare Membership Tiers →
        </Link>
      </div>
    );
  }

  const householdItems = items.filter((i) => i.track === "household");
  const orgItems = items.filter((i) => i.track === "track_b_org");
  const filenameCheck = checkGrantsGovFilenameLocal(filenameInput);

  async function updateStatus(id: string, status: ReadinessStatus) {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/workspace/readiness/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: DocumentReadinessDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to update status.");
      } else {
        setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function updateExpiryDate(id: string, dateVal: string) {
    setBusyId(id);
    const res = await fetch(`/api/workspace/readiness/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ freshUntilDate: dateVal || null }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      item?: DocumentReadinessDTO;
    };
    if (res.ok && data.ok && data.item) {
      setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
    }
    setBusyId(null);
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-2 rounded-xl border border-[#d6c5af] bg-[#ffffff] px-4 py-3 text-xs text-[#594436]">
        <ShieldCheckIcon size={15} className="mt-0.5 shrink-0 text-[#8a572a]" />
        <span>
          <strong>Zero Raw PII Stored:</strong> Only status &amp; expiration
          dates are saved here. Keep your actual SSN, tax transcripts, and PDF
          documents safely on your own device.
        </span>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Household Track */}
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
        <h2 className="text-lg font-semibold text-[#1f140e]">
          Household Proof &amp; 30-Day Freshness Checklist
        </h2>
        <div className="mt-4 space-y-3">
          {householdItems.map((it) => (
            <div
              key={it.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-semibold text-[#1f140e]">{it.label}</p>
                {it.notes ? (
                  <p className="mt-0.5 text-xs text-[#594436]">{it.notes}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="Fresh until date"
                  defaultValue={
                    it.freshUntilDate ? it.freshUntilDate.slice(0, 10) : ""
                  }
                  onBlur={(e) => void updateExpiryDate(it.id, e.target.value)}
                  className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                />
                <select
                  aria-label="Readiness status"
                  value={it.status}
                  disabled={busyId === it.id}
                  onChange={(e) =>
                    void updateStatus(it.id, e.target.value as ReadinessStatus)
                  }
                  className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs font-semibold"
                >
                  <option value="missing">Missing</option>
                  <option value="ready">Ready</option>
                  <option value="expiring">Expiring Soon</option>
                  <option value="expired">Needs Refresh</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Track B Organization Console (Premium) */}
      <section className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
              Premium · Organizations &amp; Startups
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#1f140e]">
              Track B Federal Readiness (SAM.gov UEI &amp; Grants.gov Validator)
            </h2>
          </div>
          {accessLevel !== "household_and_track_b" ? (
            <Link
              href="/grants/pricing?plan=premium"
              className="rounded-full bg-[#b3743c] px-4 py-1.5 text-xs font-semibold text-[#ffffff]"
            >
              Included on Premium ($49) →
            </Link>
          ) : null}
        </div>

        {accessLevel === "household_and_track_b" ? (
          <div className="mt-4 space-y-6">
            <div className="space-y-3">
              {orgItems.map((it) => (
                <div
                  key={it.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1f140e]">
                      {it.label}
                    </p>
                    <p className="mt-0.5 text-xs text-[#594436]">{it.notes}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      aria-label="UEI / Org expiration date"
                      defaultValue={
                        it.freshUntilDate ? it.freshUntilDate.slice(0, 10) : ""
                      }
                      onBlur={(e) => void updateExpiryDate(it.id, e.target.value)}
                      className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                    />
                    <select
                      value={it.status}
                      disabled={busyId === it.id}
                      onChange={(e) =>
                        void updateStatus(
                          it.id,
                          e.target.value as ReadinessStatus
                        )
                      }
                      className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs font-semibold"
                    >
                      <option value="missing">Missing</option>
                      <option value="ready">Ready</option>
                      <option value="expiring">Expiring Soon</option>
                      <option value="expired">Expired</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {/* Instant Grants.gov Attachment Filename Validator */}
            <div className="rounded-xl border border-[#d6c5af] bg-[#231710] p-5 text-[#fbf7f2]">
              <h3 className="text-sm font-semibold text-[#e7ba8c]">
                Grants.gov Attachment Filename Validator
              </h3>
              <p className="mt-1 text-xs text-[#decbb7]">
                Grants.gov rejects submissions with spaces, special characters,
                or filenames ≥ 50 characters. Test your filename locally before
                uploading:
              </p>
              <input
                type="text"
                value={filenameInput}
                onChange={(e) => setFilenameInput(e.target.value)}
                className="mt-3 h-10 w-full rounded-xl border border-[#563d2b] bg-[#2f2016] px-3 font-mono text-xs text-[#fbf7f2]"
              />
              {filenameCheck.valid ? (
                <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircleIcon size={15} />
                  <span>Valid Grants.gov attachment filename ({filenameInput.trim().length}/49 chars).</span>
                </div>
              ) : (
                <div className="mt-3 space-y-1 text-xs text-amber-200">
                  {filenameCheck.issues.map((iss) => (
                    <p key={iss}>• {iss}</p>
                  ))}
                  <p className="pt-1 text-[#e7ba8c]">
                    Clean suggestion:{" "}
                    <code className="rounded bg-[#2f2016] px-1.5 py-0.5 font-mono">
                      {filenameCheck.suggested}
                    </code>
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs text-[#594436]">
            Includes annual `SAM.gov` 12-char UEI renewal countdown, `EBiz POC / AOR`
            tracking, and instant `Grants.gov` PDF filename validation.
          </p>
        )}
      </section>
    </div>
  );
}
