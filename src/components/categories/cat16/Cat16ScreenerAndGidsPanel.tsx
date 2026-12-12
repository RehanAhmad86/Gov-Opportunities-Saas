"use client";

import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import { CheckCircleIcon, ExternalLinkIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import type { Cat16ScreenerResult } from "@/services/cat16/disability-veterans-query.service";

export default function Cat16ScreenerAndGidsPanel({
  initialResult,
}: {
  initialResult: Cat16ScreenerResult;
}) {
  const [track, setTrack] = useState<"veteran" | "civilian_disability" | "caregiver_survivor">(
    initialResult.track
  );
  const [state, setState] = useState(initialResult.stateCode);
  const [vaRatingPct, setVaRatingPct] = useState(String(initialResult.vaRatingPct));
  const [onsetAge, setOnsetAge] = useState(String(initialResult.disabilityOnsetAge));
  const [monthlyEarnings, setMonthlyEarnings] = useState(
    String(initialResult.monthlyEarningsUsd)
  );
  const [schoolQuery, setSchoolQuery] = useState("university");
  const { openUnlockModal } = useAccessGate();
  const [result, setResult] = useState<Cat16ScreenerResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runScreener(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({
        track,
        state,
        vaRatingPct,
        disabilityOnsetAge: onsetAge,
        monthlyEarningsUsd: monthlyEarnings,
        schoolQuery,
      });
      const res = await fetch(`/api/cat-16/gids-screener?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
      } & Partial<Cat16ScreenerResult>;
      if (!res.ok || !json.ok || !json.stateCode) {
        const msg = json.error ?? "Unable to run screener.";
        if (res.status === 403 || json.code === "CALCULATOR_LIMIT_REACHED") {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        setErrorMsg(msg);
        return;
      }
      setResult(json as Cat16ScreenerResult);
    } catch {
      setErrorMsg("Network error running screener.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            Dual-Track Disability, VA Rating &amp; Live VA GIDS GI Bill Screener
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e]">
            Check ABLE (&lt;46), 2027 SGA ($1,770), VA Rating Unlocks &amp; Approved GI Bill Schools
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d]">
          <ShieldCheckIcon size={13} />
          FY27 SAH Cap: $133,042 · VET TEC 2.0 Active
        </span>
      </div>

      <form
        onSubmit={runScreener}
        className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        <div>
          <label htmlFor="c16-track" className="block text-[11px] font-semibold text-[#594436]">
            Profile Track
          </label>
          <select
            id="c16-track"
            value={track}
            onChange={(e) => setTrack(e.target.value as typeof track)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs text-[#1f140e]"
          >
            <option value="veteran">Veteran / Service Member</option>
            <option value="civilian_disability">Civilian Disability</option>
            <option value="caregiver_survivor">Caregiver / Survivor</option>
          </select>
        </div>

        <div>
          <label htmlFor="c16-state" className="block text-[11px] font-semibold text-[#594436]">
            State / DC
          </label>
          <select
            id="c16-state"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs text-[#1f140e]"
          >
            {US_STATES_AND_DC.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="c16-va-pct" className="block text-[11px] font-semibold text-[#594436]">
            VA Disability Rating
          </label>
          <select
            id="c16-va-pct"
            value={vaRatingPct}
            onChange={(e) => setVaRatingPct(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs text-[#1f140e]"
          >
            <option value="0">0% / Non-Service</option>
            <option value="10">10%–40% Service-Connected</option>
            <option value="50">50%–60% Service-Connected</option>
            <option value="70">70%–90% Service-Connected</option>
            <option value="100">100% P&amp;T / TDIU</option>
          </select>
        </div>

        <div>
          <label htmlFor="c16-onset" className="block text-[11px] font-semibold text-[#594436]">
            Disability Onset Age
          </label>
          <input
            id="c16-onset"
            type="number"
            min={0}
            max={99}
            value={onsetAge}
            onChange={(e) => setOnsetAge(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          />
        </div>

        <div>
          <label htmlFor="c16-earn" className="block text-[11px] font-semibold text-[#594436]">
            Monthly Work Earnings
          </label>
          <input
            id="c16-earn"
            type="number"
            min={0}
            step={50}
            value={monthlyEarnings}
            onChange={(e) => setMonthlyEarnings(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="c16-school" className="block text-[11px] font-semibold text-[#594436]">
              GI Bill School Lookup
            </label>
            <input
              id="c16-school"
              type="text"
              value={schoolQuery}
              onChange={(e) => setSchoolQuery(e.target.value)}
              placeholder="e.g. texas, state"
              className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs text-[#1f140e]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-9 shrink-0 rounded-lg bg-[#5c371d] px-3 text-xs font-semibold text-[#ffffff] hover:bg-[#4c2d17] disabled:opacity-50"
          >
            {loading ? "Checking…" : "Run"}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900"
        >
          {errorMsg}
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            ABLE (&lt;46) &amp; 2026/2027 SSA Thresholds
          </p>
          <p className="mt-1 text-xs font-medium text-[#1f140e]">{result.ableNote}</p>
          <ul className="mt-2 space-y-1 text-xs text-[#3f2d22]">
            <li className="flex items-center gap-1.5">
              <CheckCircleIcon
                size={13}
                className={result.below2027SgaNonBlind ? "text-emerald-700" : "text-[#9a7d65]"}
              />
              <span>
                {result.below2027SgaNonBlind
                  ? "Below 2027 Non-Blind SGA ($1,770/mo · $1,690 in 2026)"
                  : "Above 2027 Non-Blind SGA ($1,770/mo) — check Ticket to Work / Blind ($2,950)"}
              </span>
            </li>
            <li className="text-[11px] text-[#594436]">
              SSDI TWP trigger: $1,210/mo (2026) &rarr; $1,270/mo (2027) (
              {result.triggers2027Twp ? "TWP triggered" : "below TWP"}).
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            {result.stateCode} State DVA, Tax Relief &amp; Unlocks ({result.vaRatingPct}% Rating)
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {result.vaUnlockBadges.map((b) => (
              <span
                key={b}
                className="rounded-md border border-[#d6c5af] bg-[#ffffff] px-2 py-0.5 text-[11px] font-semibold text-[#5c371d]"
              >
                {b}
              </span>
            ))}
          </div>
          {result.statePortal && (
            <p className="mt-2 text-xs text-[#594436]">
              <strong>{result.statePortal.dvaName}:</strong> {result.statePortal.vetPropertyTaxSummary}{" "}
              {isSafeHttpUrl(result.statePortal.dvaUrl) && (
                <a
                  href={result.statePortal.dvaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-semibold text-[#5c371d] hover:underline"
                >
                  DVA <ExternalLinkIcon size={11} />
                </a>
              )}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            Live VA GIDS Schools ({result.gidsLive ? "Live 200" : "Support Offices Tab"})
          </p>
          {result.gidsSchools.length > 0 ? (
            <ul className="mt-1.5 space-y-1.5 text-xs">
              {result.gidsSchools.slice(0, 3).map((s) => (
                <li key={s.facilityCode} className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <a
                      href={s.giBillUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate font-semibold text-[#5c371d] hover:underline"
                    >
                      {s.name}
                    </a>
                    <span className="text-[11px] text-[#594436]">
                      {s.city}, {s.state} {s.yellowRibbon ? "· Yellow Ribbon" : ""}
                    </span>
                  </div>
                  {s.bah && (
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-[#1f140e]">
                      ${s.bah}/mo
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-[#594436]">
              Enter a school name (e.g. &ldquo;university&rdquo;, &ldquo;community&rdquo;) and click Run to check live VA GIDS MHA &amp; Yellow Ribbon status.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
