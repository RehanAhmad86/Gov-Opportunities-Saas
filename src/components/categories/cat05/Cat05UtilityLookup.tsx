"use client";

import { useState } from "react";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import { MapPinIcon, SearchIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import type { OpportunityListItemDTO } from "@/types/cat01-discovery";

interface UtilityLookupResponse {
  ok: boolean;
  error?: string;
  location?: {
    zip: string;
    city: string;
    state: string;
    stateName: string;
  };
  utility?: {
    companyId: string | null;
    utilityName: string | null;
    utilities: Array<{ company_id?: string; utility_name?: string }>;
    residentialRatePerKwh: number | null;
    commercialRatePerKwh: number | null;
  };
  stateProgrammes?: OpportunityListItemDTO[];
}

export default function Cat05UtilityLookup() {
  const [zipInput, setZipInput] = useState<string>("80202");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<UtilityLookupResponse | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = zipInput.replace(/\D/g, "").slice(0, 5);
    if (cleaned.length !== 5) {
      setErrorMsg("Enter a valid 5-digit U.S. ZIP code.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cat-05/utility-lookup?zip=${encodeURIComponent(cleaned)}`);
      const data = (await res.json()) as UtilityLookupResponse;
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Could not resolve utility for this ZIP.");
      }
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to query NLR Utility Rates API."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#1f140e]">
              ZIP-to-Electric Utility &amp; State Rebate Matcher
            </h2>
            <p className="mt-0.5 text-xs text-[#594436]">
              Powered by live U.S. NLR (formerly NREL) Utility Rates API v3. Enter your
              5-digit ZIP code to identify your electric utility provider, residential
              $/kWh rate, and state energy rebate portals.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 border border-emerald-300">
            <ShieldCheckIcon size={13} />
            <span>NLR Live API v3</span>
          </span>
        </div>

        <form onSubmit={handleLookup} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1 sm:max-w-xs">
            <label
              htmlFor="cat05-utility-zip"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              5-Digit U.S. ZIP Code
            </label>
            <div className="relative mt-1.5">
              <MapPinIcon
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="cat05-utility-zip"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={zipInput}
                onChange={(e) => setZipInput(e.target.value)}
                placeholder="e.g. 80202, 10001, 90210"
                className="min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] pr-3 pl-9 font-mono text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#5c371d] px-5 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50 sm:text-sm"
          >
            <SearchIcon size={15} />
            <span>{loading ? "Looking up Utility..." : "Match My Utility"}</span>
          </button>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 sm:text-sm"
          >
            {errorMsg}
          </div>
        )}
      </div>

      {result?.location && result.utility && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#cbb8a0] bg-[#f3ece2] p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                  Matched Location
                </span>
                <p className="mt-1 text-base font-semibold text-[#1f140e]">
                  {result.location.city}, {result.location.state}
                </p>
                <p className="font-mono text-xs text-[#594436]">
                  ZIP {result.location.zip} · {result.location.stateName}
                </p>
              </div>

              <div className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                  Electric Utility Company
                </span>
                <p className="mt-1 break-words text-base font-semibold text-[#1f140e]">
                  {result.utility.utilityName || "Utility record pending"}
                </p>
                {result.utility.companyId && (
                  <p className="font-mono text-xs text-[#594436]">
                    EIA Utility ID: {result.utility.companyId}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                  Avg Residential Rate
                </span>
                <p className="mt-1 font-mono text-lg font-bold text-[#5c371d]">
                  {result.utility.residentialRatePerKwh !== null
                    ? `$${result.utility.residentialRatePerKwh.toFixed(4)} / kWh`
                    : "N/A"}
                </p>
                <p className="text-xs text-[#594436]">From NLR Utility Rates API</p>
              </div>

              <div className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                  Utility Rebate Check
                </span>
                <a
                  href="https://www.energystar.gov/rebate-finder"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center rounded-full bg-[#5c371d] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff] hover:bg-[#462915]"
                >
                  Open ENERGY STAR Rebate Finder
                </a>
              </div>
            </div>
          </div>

          {result.stateProgrammes && result.stateProgrammes.length > 0 && (
            <div>
              <h3 className="mb-3 text-base font-semibold text-[#1f140e]">
                Official {result.location.stateName} ({result.location.state}) State
                Energy &amp; Rebate Programmes
              </h3>
              <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {result.stateProgrammes.map((item) => (
                  <OpportunityCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
