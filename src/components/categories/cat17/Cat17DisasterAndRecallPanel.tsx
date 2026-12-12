"use client";

import { useState } from "react";
import {
  AlertCircleIcon,
  ExternalLinkIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { formatCompactUsd, isSafeHttpUrl } from "@/lib/formatting/display";
import type { Cat17DisasterRecallLookupResult } from "@/services/cat17/community-query.service";

export default function Cat17DisasterAndRecallPanel({
  initialResult,
}: {
  initialResult: Cat17DisasterRecallLookupResult;
}) {
  const [state, setState] = useState(initialResult.stateCode);
  const [county, setCounty] = useState("");
  const [recallProduct, setRecallProduct] = useState("smoke");
  const [result, setResult] = useState<Cat17DisasterRecallLookupResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({
        state,
        county: county.trim(),
        recallProduct: recallProduct.trim() || "smoke",
      });
      const res = await fetch(`/api/cat-17/disaster-recall-lookup?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
      } & Partial<Cat17DisasterRecallLookupResult>;
      if (!res.ok || !json.ok || !json.stateCode) {
        throw new Error(json.error ?? "Lookup failed.");
      }
      setResult(json as Cat17DisasterRecallLookupResult);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to check live FEMA / CPSC feeds.");
    } finally {
      setLoading(false);
    }
  }

  const portal = result.statePortal;

  return (
    <section className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            Live OpenFEMA Disaster Lookup · CPSC Product Recalls · State OEM &amp; NAUPA Unclaimed Property
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e]">
            Check County FEMA Declarations (FY26 $44,800 / FY27 $46,400 IHP), Safety Recalls &amp; State Money Search
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d]">
          <ShieldCheckIcon size={13} />
          Zero-Fee Official Gov · 211 / Feeding America Nonprofit
        </span>
      </div>

      <form
        onSubmit={runLookup}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label htmlFor="c17-state" className="block text-[11px] font-semibold text-[#594436]">
            State / DC
          </label>
          <select
            id="c17-state"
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
          <label htmlFor="c17-county" className="block text-[11px] font-semibold text-[#594436]">
            County / Parish (optional FEMA filter)
          </label>
          <input
            id="c17-county"
            type="text"
            value={county}
            onChange={(e) => setCounty(e.target.value)}
            placeholder="e.g., Miami-Dade, Harris, Buncombe"
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          />
        </div>

        <div>
          <label htmlFor="c17-recall" className="block text-[11px] font-semibold text-[#594436]">
            CPSC Recall Product Check
          </label>
          <input
            id="c17-recall"
            type="text"
            value={recallProduct}
            onChange={(e) => setRecallProduct(e.target.value)}
            placeholder="e.g., smoke, heater, crib, lithium"
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="h-9 w-full rounded-lg bg-[#231710] px-4 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c271a] disabled:opacity-60"
          >
            {loading ? "Querying OpenFEMA & CPSC…" : "Check Disasters, Recalls & State Portal"}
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

      {portal && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              State Emergency Mgmt (OEM)
            </p>
            <p className="mt-1 text-sm font-semibold text-[#1f140e]">{portal.oemName}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-[#594436]">
              <MapPinIcon size={12} className="shrink-0 text-[#764827]" />
              {portal.oemCity}, {portal.state} · {portal.oemPhone}
            </p>
            {isSafeHttpUrl(portal.oemUrl) && (
              <a
                href={portal.oemUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
              >
                <span>Open State OEM Portal</span>
                <ExternalLinkIcon size={11} />
              </a>
            )}
          </div>

          <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              Official Free Unclaimed Property
            </p>
            <p className="mt-1 text-sm font-semibold text-[#1f140e]">
              {portal.stateName} Unclaimed Money (NAUPA)
            </p>
            <p className="mt-1 text-xs text-[#594436]">
              {portal.specialInitiativeNote ??
                "Search forgotten bank accounts, utility deposits & payroll checks — always $0 free directly via state."}
            </p>
            {isSafeHttpUrl(portal.unclaimedUrl) && (
              <a
                href={portal.unclaimedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
              >
                <span>Search State Unclaimed Money</span>
                <ExternalLinkIcon size={11} />
              </a>
            )}
          </div>

          <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              Library Passes &amp; 211 Helpline
            </p>
            <p className="mt-1 text-sm font-semibold text-[#1f140e]">
              {portal.libraryPassNote}
            </p>
            <p className="mt-1 text-xs text-[#594436]">
              Dial <strong>211</strong> (Nonprofit / Community network) for emergency food banks, shelter, or local CAA referrals.
            </p>
            <a
              href="https://www.211.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
            >
              <span>Visit 211.org (Nonprofit)</span>
              <ExternalLinkIcon size={11} />
            </a>
          </div>
        </div>
      )}

      {(result.femaDeclarations.length > 0 || result.cpscRecalls.length > 0) && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#e4d8c8] bg-[#fdfaf5] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1f140e]">
                Live OpenFEMA Declarations ({result.stateCode})
              </p>
              <span className="rounded bg-[#f3ece2] px-2 py-0.5 text-[10px] font-semibold text-[#5c371d]">
                {result.femaLive ? "Live OpenFEMA v2" : "Offline"}
              </span>
            </div>
            {result.femaDeclarations.length === 0 ? (
              <p className="mt-2 text-xs text-[#594436]">
                No matching OpenFEMA declarations returned for those filters.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {result.femaDeclarations.map((d) => (
                  <li
                    key={`${d.disasterNumber}-${d.declarationCode}`}
                    className="rounded-lg border border-[#e4d8c8] bg-[#ffffff] p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-semibold text-[#1f140e]">
                        {d.declarationCode} · {d.incidentType}
                      </span>
                      <div className="flex items-center gap-1">
                        {d.iaDeclared && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                            Individual Assistance ({formatCompactUsd(d.ihpCapUsd)} cap)
                          </span>
                        )}
                        {!d.iaDeclared && d.paDeclared && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                            Public Assistance Only
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-[#594436]">
                      {d.title} ({d.designatedArea}) · {d.declarationDate}
                    </p>
                    {isSafeHttpUrl(d.femaUrl) && (
                      <a
                        href={d.femaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                      >
                        <span>FEMA DR-{d.disasterNumber}</span>
                        <ExternalLinkIcon size={10} />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-[#e4d8c8] bg-[#fdfaf5] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1f140e]">
                Live CPSC SaferProducts Safety Recalls
              </p>
              <span className="rounded bg-[#f3ece2] px-2 py-0.5 text-[10px] font-semibold text-[#5c371d]">
                {result.cpscLive ? "Live CPSC API" : "Offline"}
              </span>
            </div>
            {result.cpscRecalls.length === 0 ? (
              <p className="mt-2 text-xs text-[#594436]">
                No CPSC recalls returned for &ldquo;{recallProduct}&rdquo;.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {result.cpscRecalls.map((r) => (
                  <li
                    key={`${r.recallNumber}-${r.recallDate}`}
                    className="rounded-lg border border-[#e4d8c8] bg-[#ffffff] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1f140e]">
                        <AlertCircleIcon size={12} className="text-amber-700" />
                        Recall #{r.recallNumber || "CPSC"}
                      </span>
                      <span className="font-mono text-[11px] text-[#764827]">{r.recallDate}</span>
                    </div>
                    <p className="mt-1 text-[#594436]">{r.title}</p>
                    {isSafeHttpUrl(r.url) && (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                      >
                        <span>View CPSC Remedy</span>
                        <ExternalLinkIcon size={10} />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

