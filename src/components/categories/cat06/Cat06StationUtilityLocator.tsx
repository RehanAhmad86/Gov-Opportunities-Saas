"use client";

import { useState } from "react";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import {
  ExternalLinkIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type { OpportunityListItemDTO } from "@/types/cat01-discovery";

interface LocatorResponse {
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
    residentialRatePerKwh: number | null;
  };
  nearestStations?: Array<{
    id?: number;
    name?: string;
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
    network: string;
    dcfcPorts: number;
    level2Ports: number;
    distanceMiles: number | null;
    url: string;
  }>;
  stateProgrammes?: OpportunityListItemDTO[];
}

export default function Cat06StationUtilityLocator() {
  const [zipInput, setZipInput] = useState<string>("90015");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<LocatorResponse | null>(null);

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
      const res = await fetch(
        `/api/cat-06/station-utility-lookup?zip=${encodeURIComponent(cleaned)}`
      );
      const data = (await res.json()) as LocatorResponse;
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Could not resolve ZIP EV stations & utility.");
      }
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to query NLR AFDC APIs."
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
              ZIP Nearby Public EV Chargers &amp; Local Utility EVSE Matcher
            </h2>
            <p className="mt-0.5 text-xs text-[#594436]">
              Combines live U.S. NLR Alternative Fuel Stations API v1 (within 25 miles)
              with NLR Utility Rates API v3 so you can match both nearby charging access
              and utility charger/TOU rate rebates.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            <ShieldCheckIcon size={13} />
            <span>NLR AFDC Live</span>
          </span>
        </div>

        <form onSubmit={handleLookup} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1 sm:max-w-xs">
            <label
              htmlFor="cat06-zip"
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
                id="cat06-zip"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={zipInput}
                onChange={(e) => setZipInput(e.target.value)}
                placeholder="e.g. 90015, 98101, 10001"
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
            <span>{loading ? "Searching Chargers & Utility..." : "Check Chargers & Utility"}</span>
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

      {result?.location && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Location Matched
              </span>
              <p className="mt-1 text-base font-semibold text-[#1f140e]">
                {result.location.city}, {result.location.state}
              </p>
              <p className="font-mono text-xs text-[#594436]">ZIP {result.location.zip}</p>
            </div>

            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Electric Utility (EVSE / TOU Rebates)
              </span>
              <p className="mt-1 break-words text-base font-semibold text-[#1f140e]">
                {result.utility?.utilityName || "Utility record pending"}
              </p>
              {result.utility?.residentialRatePerKwh !== null &&
                result.utility?.residentialRatePerKwh !== undefined && (
                  <p className="font-mono text-xs text-[#594436]">
                    Avg rate: ${result.utility.residentialRatePerKwh.toFixed(4)} / kWh
                  </p>
                )}
            </div>

            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Nearby Public Stations
              </span>
              <p className="mt-1 font-mono text-lg font-bold text-[#5c371d]">
                {result.nearestStations?.length ?? 0} nearest found
              </p>
              <p className="text-xs text-[#594436]">Public Level 2 &amp; DC Fast stations</p>
            </div>
          </div>

          {result.nearestStations && result.nearestStations.length > 0 && (
            <div>
              <h3 className="mb-3 text-base font-semibold text-[#1f140e]">
                Nearest Public EV Charging Stations around {result.location.zip}
              </h3>
              <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {result.nearestStations.map((st, idx) => (
                  <article
                    key={st.id ?? idx}
                    className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                        {st.network}
                      </span>
                      {st.distanceMiles !== null && (
                        <span className="font-mono text-[11px] font-semibold text-[#764827]">
                          {st.distanceMiles} mi away
                        </span>
                      )}
                    </div>
                    <h4 className="mt-2 break-words text-sm font-semibold text-[#1f140e]">
                      {st.name}
                    </h4>
                    <p className="mt-1 text-xs text-[#594436]">
                      {[st.address, st.city, st.state, st.zip].filter(Boolean).join(", ")}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-[#f0e7da] pt-3 text-xs">
                      <span className="font-mono text-[#5c371d]">
                        DCFC: {st.dcfcPorts} · L2: {st.level2Ports}
                      </span>
                      <a
                        href={st.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                      >
                        <span>AFDC Map</span>
                        <ExternalLinkIcon size={12} />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {result.stateProgrammes && result.stateProgrammes.length > 0 && (
            <div>
              <h3 className="mb-3 text-base font-semibold text-[#1f140e]">
                {result.location.stateName} ({result.location.state}) State EV &amp;
                Utility Incentives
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
