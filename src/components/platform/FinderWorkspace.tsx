"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessGateHydrator,
  useAccessGate,
} from "@/components/auth/AccessGateContext";
import BlurredMoreResultsGrid from "@/components/auth/BlurredMoreResultsGrid";
import GuestPreviewBanner from "@/components/auth/GuestPreviewBanner";
import LockedSearchAndFilterBar from "@/components/auth/LockedSearchAndFilterBar";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { scrollToPageTop } from "@/lib/ui/scroll";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";
import type {
  FinderGoalKey,
  FinderQueryFilters,
} from "@/lib/validation/platform-query-params";
import type { OpportunityListItemDTO, PaginationMeta } from "@/types/cat01-discovery";
import type { AudienceType, GovLevel } from "@/types/ingestion";

interface FinderWorkspaceProps {
  initialFilters: FinderQueryFilters;
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialCategoryCounts: Array<{ category: string; count: number }>;
  initialGuestLimited?: boolean;
  initialIsGuest?: boolean;
  initialSearchTrial?: SearchTrialStatusDTO;
  initialSearchBlocked?: boolean;
}

const GOAL_OPTIONS: Array<{ id: FinderGoalKey; label: string }> = [
  { id: "all", label: "All Aid & Grants" },
  { id: "cash_food", label: "Cash, Food & Tax Credits" },
  { id: "housing", label: "Housing, Rent & Veterans" },
  { id: "health_care", label: "Healthcare, Childcare & Seniors" },
  { id: "education_jobs", label: "Education, Training & Unemployment" },
  { id: "business_ngo_ag", label: "Business, Nonprofits & Rural" },
  { id: "energy_ev", label: "Energy, Utilities, EV & Climate" },
  { id: "legal_disaster", label: "Legal Aid, Disasters & 211" },
];

const AUDIENCE_OPTS: Array<{ id: "" | AudienceType; label: string }> = [
  { id: "", label: "Any Household or Org" },
  { id: "individual", label: "Individuals" },
  { id: "family", label: "Families & Parents" },
  { id: "homeowner", label: "Homeowners & Renters" },
  { id: "student", label: "Students & Learners" },
  { id: "senior", label: "Seniors (55+ / 65+)" },
  { id: "veteran", label: "Veterans & Military" },
  { id: "disability", label: "Disability Support" },
  { id: "business", label: "Small Businesses" },
  { id: "nonprofit", label: "Nonprofits & NGOs" },
  { id: "farmer", label: "Farmers & Rural" },
];

export default function FinderWorkspace({
  initialFilters,
  initialItems,
  initialPagination,
  initialCategoryCounts,
  initialGuestLimited = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: FinderWorkspaceProps) {
  const router = useRouter();
  const { syncAccessState, openUnlockModal } = useAccessGate();
  const [filters, setFilters] = useState<FinderQueryFilters>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.q);
  const [items, setItems] = useState(initialItems);
  const [pagination, setPagination] = useState(initialPagination);
  const [categoryCounts, setCategoryCounts] = useState(initialCategoryCounts);
  const [guestLimited, setGuestLimited] = useState(initialGuestLimited);
  const [loading, setLoading] = useState(false);
  const [presetMsg, setPresetMsg] = useState<string | null>(null);

  const isFirst = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const syncUrl = useCallback((f: FinderQueryFilters) => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams();
    if (f.q) qs.set("q", f.q);
    if (f.state) qs.set("state", f.state);
    if (f.stateOnly) qs.set("stateOnly", "true");
    if (f.audience) qs.set("audience", f.audience);
    if (f.goal !== "all") qs.set("goal", f.goal);
    if (f.level) qs.set("level", f.level);
    if (f.grantsOnly) qs.set("grantsOnly", "true");
    if (f.govOnly) qs.set("govOnly", "true");
    if (f.page > 1) qs.set("page", String(f.page));
    const str = qs.toString();
    window.history.replaceState(
      null,
      "",
      str ? `${window.location.pathname}?${str}` : window.location.pathname
    );
  }, []);

  useEffect(() => {
    // Unpaid preview users submit search explicitly so typing doesn't burn their 1 trial search
    if (guestLimited) return;
    const t = setTimeout(() => {
      setFilters((prev) =>
        prev.q === searchInput ? prev : { ...prev, q: searchInput, page: 1 }
      );
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput, guestLimited]);

  useEffect(() => {
    syncUrl(filters);
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const qs = new URLSearchParams();
    if (filters.q) qs.set("q", filters.q);
    if (filters.state) qs.set("state", filters.state);
    if (filters.stateOnly) qs.set("stateOnly", "true");
    if (filters.audience) qs.set("audience", filters.audience);
    if (filters.goal !== "all") qs.set("goal", filters.goal);
    if (filters.level) qs.set("level", filters.level);
    if (filters.grantsOnly) qs.set("grantsOnly", "true");
    if (filters.govOnly) qs.set("govOnly", "true");
    qs.set("page", String(filters.page));
    qs.set("limit", String(filters.limit));

    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/finder?${qs.toString()}`, {
          signal: ctrl.signal,
        });
        const json = (await res.json()) as {
          ok: boolean;
          code?: string;
          error?: string;
          items?: OpportunityListItemDTO[];
          pagination?: PaginationMeta;
          categoryCounts?: Array<{ category: string; count: number }>;
          isLockedPreview?: boolean;
          searchTrial?: SearchTrialStatusDTO;
        };
        if (json.searchTrial) {
          syncAccessState({ searchTrial: json.searchTrial });
        }
        if (res.status === 403 && json.code === "SEARCH_TRIAL_USED") {
          openUnlockModal({
            headline: "Your 1 free trial search has been used",
            subline:
              json.error ||
              "Sign up and choose a plan to unlock unlimited searches across all categories.",
          });
          return;
        }
        if (res.ok && json.ok && json.items && json.pagination) {
          setItems(json.items);
          setPagination(json.pagination);
          if (json.categoryCounts) setCategoryCounts(json.categoryCounts);
          setGuestLimited(Boolean(json.isLockedPreview ?? json.pagination.isLockedPreview));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => ctrl.abort();
  }, [filters, syncUrl, openUnlockModal, syncAccessState]);

  const categoryNameMap = new Map(
    CATEGORY_REGISTRY.map((c) => [c.code, c])
  );

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      <AccessGateHydrator
        isPaid={!initialGuestLimited}
        isGuest={initialIsGuest}
        searchTrial={initialSearchTrial}
        searchBlocked={initialSearchBlocked}
      />

      {guestLimited ? (
        <LockedSearchAndFilterBar
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onSubmitSearch={() =>
            setFilters((prev) => ({ ...prev, q: searchInput.trim(), page: 1 }))
          }
          loading={loading}
          placeholder="Try your 1 free search across all categories (e.g., SNAP, rent, Pell)..."
          totalCount={pagination.total}
          shownCount={items.length}
        />
      ) : (
        <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="finder-state"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              State / DC
            </label>
            <select
              id="finder-state"
              value={filters.state}
              onChange={(e) =>
                setFilters((f) => ({ ...f, state: e.target.value, page: 1 }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All States &amp; Nationwide</option>
              {US_STATES_AND_DC.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} — {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="finder-audience"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Who Needs Support
            </label>
            <select
              id="finder-audience"
              value={filters.audience}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  audience: e.target.value as "" | AudienceType,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              {AUDIENCE_OPTS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="finder-goal"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Assistance Goal
            </label>
            <select
              id="finder-goal"
              value={filters.goal}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  goal: e.target.value as FinderGoalKey,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              {GOAL_OPTIONS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="finder-level"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Government Level
            </label>
            <select
              id="finder-level"
              value={filters.level}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  level: e.target.value as "" | GovLevel,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">Federal, State &amp; Local</option>
              <option value="federal">Federal Only</option>
              <option value="state">State Only</option>
              <option value="county">County Only</option>
              <option value="city">City Only</option>
            </select>
          </div>

          <div className="relative">
            <label
              htmlFor="finder-q"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Keyword Search
            </label>
            <div className="relative mt-1">
              <SearchIcon
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="finder-q"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="SNAP, Section 8, Pell, SBIR, FEMA…"
                className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e]"
              />
            </div>
          </div>
        </div>

        {/* Toggle Pills */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e7da] pt-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#3f2d22]">
            {filters.state && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                <input
                  type="checkbox"
                  checked={filters.stateOnly}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      stateOnly: e.target.checked,
                      page: 1,
                    }))
                  }
                />
                <span>Only {filters.state}-specific rules (hide nationwide)</span>
              </label>
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
              <input
                type="checkbox"
                checked={filters.grantsOnly}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    grantsOnly: e.target.checked,
                    page: 1,
                  }))
                }
              />
              <span>Grants &amp; Free Aid Only (Hide Repayable Loans)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
              <input
                type="checkbox"
                checked={filters.govOnly}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    govOnly: e.target.checked,
                    page: 1,
                  }))
                }
              />
              <span>Official Government Only (Hide Nonprofit 211)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                const defaultName = [
                  filters.state || "All US",
                  filters.goal !== "all" ? filters.goal.replace("_", " ") : "All Aid",
                  filters.grantsOnly ? "Grants Only" : "",
                ]
                  .filter(Boolean)
                  .join(" · ");
                const res = await fetch("/api/workspace/preferences/presets", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: defaultName.slice(0, 60),
                    q: filters.q,
                    state: filters.state,
                    goal: filters.goal,
                    audience: filters.audience,
                    level: filters.level,
                    grantsOnly: filters.grantsOnly,
                    govOnly: filters.govOnly,
                  }),
                });
                const json = (await res.json()) as { ok?: boolean; error?: string };
                if (res.status === 401) {
                  router.push("/login?next=/grants/finder");
                  return;
                }
                setPresetMsg(
                  res.ok && json.ok
                    ? "Saved preset to Alert Preferences."
                    : json.error || "Unable to save preset."
                );
              }}
              className="rounded-full border border-[#cbb8a0] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:border-[#b3743c]"
            >
              Save Search Preset
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c371d]">
              <ShieldCheckIcon size={13} />
              <span>{pagination.total} matching verified records</span>
            </span>
          </div>
        </div>
        {presetMsg ? (
          <p className="mt-2 text-xs font-medium text-[#8a572a]">
            {presetMsg}{" "}
            <Link href="/dashboard/preferences" className="underline">
              Manage Presets &amp; Alerts →
            </Link>
          </p>
        ) : null}
        </div>
      )}

      {/* Category Distribution Bar */}
      {categoryCounts.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {categoryCounts.slice(0, 12).map((cc) => {
            const meta = categoryNameMap.get(cc.category);
            if (!meta) return null;
            return (
              <Link
                key={cc.category}
                href={`/grants/categories/${meta.slug}${filters.state ? `?state=${filters.state}` : ""}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#ffffff] px-3 py-1 text-xs font-medium text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2]"
              >
                <span>{meta.title}</span>
                <span className="rounded-full bg-[#f3ece2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#764827]">
                  {cc.count}
                </span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-60 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
          <p className="text-base font-semibold text-[#1f140e]">
            No programs matched those combined filters
          </p>
          <p className="mt-1 text-sm text-[#594436]">
            Try widening your state or goal selection, or check{" "}
            <Link href="/grants/local-help" className="font-semibold text-[#5c371d] underline">
              Local Offices &amp; 211 Help
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <OpportunityCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {guestLimited && !loading ? (
        <>
          <BlurredMoreResultsGrid
            hiddenCount={Math.max(0, pagination.total - items.length)}
            resourceLabel="matching programs & official portals"
          />
          <GuestPreviewBanner
            shownCount={items.length}
            totalMatched={pagination.total}
            resourceLabel="matching programs"
            currentPath="/grants/finder"
          />
        </>
      ) : null}

      {pagination.totalPages > 1 && !guestLimited && (
        <div className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-sm">
          <span className="text-xs text-[#594436]">
            Page <strong>{pagination.page}</strong> of{" "}
            <strong>{pagination.totalPages}</strong> ({pagination.total} results)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => {
                setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }));
                scrollToPageTop();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
            >
              <ChevronLeftIcon size={13} />
              Prev
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => {
                setFilters((f) => ({ ...f, page: f.page + 1 }));
                scrollToPageTop();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
            >
              Next
              <ChevronRightIcon size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Custom Missing-Grant Concierge Callout */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d6c5af] bg-[#ffffff] px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-[#1f140e]">
            Can&apos;t find an exact county, municipal, or specialized grant?
          </p>
          <p className="text-xs text-[#594436]">
            Paid members can request custom aid research and import matched
            official options directly into My Pipeline.
          </p>
        </div>
        <Link
          href="/dashboard/requests"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#231710] px-4 py-2 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
        >
          <span>Request Custom Aid Research →</span>
        </Link>
      </div>
    </section>
  );
}
