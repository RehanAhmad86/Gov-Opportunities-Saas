"use client";

import { useState } from "react";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import {
  ExternalLinkIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import type { OpportunityListItemDTO } from "@/types/cat01-discovery";

interface ScorecardResponse {
  ok: boolean;
  error?: string;
  totalMatches?: number;
  schools?: Array<{
    id?: number;
    name: string;
    city: string;
    state: string;
    zip: string;
    url: string;
    ownershipLabel: string;
    inStateTuitionUsd: number | null;
    avgNetPriceUsd: number | null;
    pellGrantPercent: number | null;
    enrollment: number | null;
  }>;
  stateAidProgrammes?: OpportunityListItemDTO[];
}

export default function Cat07ScorecardLookup() {
  const [stateCode, setStateCode] = useState<string>("CA");
  const [schoolQuery, setSchoolQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScorecardResponse | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!stateCode && !schoolQuery.trim()) {
      setErrorMsg("Select a state or enter a college name.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      if (stateCode) params.set("state", stateCode);
      if (schoolQuery.trim()) params.set("q", schoolQuery.trim());

      const res = await fetch(`/api/cat-07/scorecard-lookup?${params.toString()}`);
      const data = (await res.json()) as ScorecardResponse;
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Failed to look up Title IV institutions.");
      }
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not query U.S. Dept. of Education College Scorecard."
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
              Live College Financial Aid &amp; Pell Rate Finder (College Scorecard)
            </h2>
            <p className="mt-0.5 text-xs text-[#594436]">
              Queries live U.S. Department of Education College Scorecard data for
              in-state tuition, average net price after grants, Pell Grant share, and
              matching state aid portals.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            <ShieldCheckIcon size={13} />
            <span>ED Scorecard API</span>
          </span>
        </div>

        <form onSubmit={handleLookup} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="min-w-0 md:col-span-4">
            <label
              htmlFor="cat07-sc-state"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              State (For In-State &amp; State Aid Match)
            </label>
            <select
              id="cat07-sc-state"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="">Any U.S. State</option>
              {US_STATES_AND_DC.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 md:col-span-5">
            <label
              htmlFor="cat07-sc-q"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              College or University Name (Optional)
            </label>
            <div className="relative mt-1.5">
              <SearchIcon
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="cat07-sc-q"
                type="search"
                value={schoolQuery}
                onChange={(e) => setSchoolQuery(e.target.value)}
                placeholder="e.g. Community College, State University..."
                className="min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] pr-3 pl-9 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-end md:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#5c371d] px-5 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50 sm:text-sm"
            >
              <SearchIcon size={15} />
              <span>{loading ? "Loading Colleges..." : "Compare Net Price"}</span>
            </button>
          </div>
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

      {result?.schools && (
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#1f140e]">
                Top Matched Title IV Colleges ({result.totalMatches ?? 0} total matching)
              </h3>
              <span className="text-xs text-[#594436]">
                Sorted by undergraduate enrollment · Max Pell Grant: $7,395/yr
              </span>
            </div>
            <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {result.schools.map((sc, idx) => {
                const safeUrl = isSafeHttpUrl(sc.url) ? sc.url : null;
                return (
                  <article
                    key={sc.id ?? idx}
                    className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                        {sc.ownershipLabel}
                      </span>
                      {sc.pellGrantPercent !== null && (
                        <span className="font-mono text-[11px] font-semibold text-emerald-900">
                          {sc.pellGrantPercent}% Pell Recipients
                        </span>
                      )}
                    </div>
                    <h4 className="mt-2 break-words text-sm font-semibold text-[#1f140e]">
                      {sc.name}
                    </h4>
                    <p className="mt-0.5 text-xs text-[#594436]">
                      {[sc.city, sc.state, sc.zip].filter(Boolean).join(", ")}
                    </p>
                    <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#faf6f0] p-2.5 text-xs">
                      <div>
                        <dt className="text-[11px] text-[#764827]">In-State Tuition</dt>
                        <dd className="font-mono font-semibold text-[#1f140e]">
                          {sc.inStateTuitionUsd !== null
                            ? `$${sc.inStateTuitionUsd.toLocaleString("en-US")}`
                            : "N/A"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[#764827]">Avg Net Price</dt>
                        <dd className="font-mono font-semibold text-[#5c371d]">
                          {sc.avgNetPriceUsd !== null
                            ? `$${sc.avgNetPriceUsd.toLocaleString("en-US")}`
                            : "N/A"}
                        </dd>
                      </div>
                    </dl>
                    {safeUrl && (
                      <div className="mt-auto border-t border-[#f0e7da] pt-3 text-right">
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                        >
                          <span>Institution Website</span>
                          <ExternalLinkIcon size={12} />
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {result.stateAidProgrammes && result.stateAidProgrammes.length > 0 && (
            <div>
              <h3 className="mb-3 text-base font-semibold text-[#1f140e]">
                Official {stateCode} State Grants &amp; Free Tuition Promises
              </h3>
              <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {result.stateAidProgrammes.map((item) => (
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
