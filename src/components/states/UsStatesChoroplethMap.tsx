"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRightIcon, MapPinIcon } from "@/components/ui/Icons";
import {
  US_MAP_HEIGHT,
  US_MAP_VIEWBOX,
  US_MAP_WIDTH,
  US_STATES_SVG_FEATURES,
} from "@/config/geography/us-states-svg";
import type { StateHubSummaryItem } from "@/services/platform/state-hub.service";

type MapMetricKey = "combined" | "programs" | "rfps" | "offices";

const METRIC_OPTIONS: Array<{ key: MapMetricKey; label: string }> = [
  { key: "combined", label: "All Activity" },
  { key: "programs", label: "State Programs" },
  { key: "rfps", label: "Open RFPs" },
  { key: "offices", label: "Local Offices" },
];

// Warm cream -> gold -> amber -> burnt bronze -> espresso palette matching Grab Grant
const CHOROPLETH_PALETTE = [
  "#f5efe6", // 0 / empty
  "#fbe9c7", // tier 1
  "#f3c674", // tier 2
  "#df9238", // tier 3
  "#b36420", // tier 4
  "#6b310d", // tier 5 (highest)
] as const;

// Tiny Mid-Atlantic / New England states where inline 2-letter text crowds geometry
const SKIP_INLINE_LABEL = new Set([
  "CT",
  "DC",
  "DE",
  "HI",
  "MA",
  "MD",
  "NH",
  "NJ",
  "RI",
  "VT",
]);

function getMetricValue(state: StateHubSummaryItem, metric: MapMetricKey): number {
  switch (metric) {
    case "programs":
      return state.stateProgramCount;
    case "rfps":
      return state.openRfpCount;
    case "offices":
      return state.localOfficeCount;
    case "combined":
    default:
      return (
        state.stateProgramCount + state.openRfpCount + state.localOfficeCount
      );
  }
}

export default function UsStatesChoroplethMap({
  states,
  hideHeaderText = false,
}: {
  states: StateHubSummaryItem[];
  hideHeaderText?: boolean;
}) {
  const router = useRouter();
  const [metric, setMetric] = useState<MapMetricKey>("combined");
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  const stateByCode = useMemo(() => {
    return new Map(states.map((s) => [s.code.toUpperCase(), s]));
  }, [states]);

  const featureByCode = useMemo(() => {
    return new Map(US_STATES_SVG_FEATURES.map((f) => [f.code, f]));
  }, []);

  // Quantile thresholds across positive state counts so mid-tier states remain visually distinct
  const thresholds = useMemo(() => {
    const positives = states
      .map((s) => getMetricValue(s, metric))
      .filter((v) => v > 0)
      .sort((a, b) => a - b);

    if (positives.length === 0) {
      return [1, 2, 3, 4];
    }

    const q = (pct: number) =>
      positives[Math.min(positives.length - 1, Math.floor(positives.length * pct))];

    return [q(0.2), q(0.45), q(0.7), q(0.88)];
  }, [states, metric]);

  function getFillColor(val: number): string {
    if (val <= 0) return CHOROPLETH_PALETTE[0];
    if (val <= thresholds[0]) return CHOROPLETH_PALETTE[1];
    if (val <= thresholds[1]) return CHOROPLETH_PALETTE[2];
    if (val <= thresholds[2]) return CHOROPLETH_PALETTE[3];
    if (val <= thresholds[3]) return CHOROPLETH_PALETTE[4];
    return CHOROPLETH_PALETTE[5];
  }

  function getTextTone(val: number): string {
    if (val > thresholds[2]) return "#fbf7f2";
    return "#3f2d22";
  }

  const hoveredFeature = hoveredCode ? featureByCode.get(hoveredCode) ?? null : null;
  const hoveredState = hoveredCode ? stateByCode.get(hoveredCode) ?? null : null;
  const dcState = stateByCode.get("DC");
  const dcFeature = featureByCode.get("DC");
  const dcVal = dcState ? getMetricValue(dcState, metric) : 0;

  // Compute safe percentage tooltip coordinates inside viewBox (-70 0 1039 618)
  const tooltipCoords = useMemo(() => {
    if (!hoveredFeature) return null;
    const minX = -70;
    const rawLeftPct = ((hoveredFeature.cx - minX) / US_MAP_WIDTH) * 100;
    const leftPct = Math.min(82, Math.max(18, rawLeftPct));
    const topPct = (hoveredFeature.cy / US_MAP_HEIGHT) * 100;
    const placeBelow = topPct < 38;
    return { leftPct, topPct, placeBelow };
  }, [hoveredFeature]);

  return (
    <section
      aria-label="Interactive US States Grant & RFP Map"
      className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-xs sm:p-6"
    >
      {/* Header & Metric Toggle */}
      <div
        className={`flex flex-wrap items-center gap-3 border-b border-[#efe4d4] pb-4 ${
          hideHeaderText ? "justify-center" : "justify-between"
        }`}
      >
        {!hideHeaderText ? (
          <div>
            <h2 className="text-base font-semibold text-[#1f140e] sm:text-lg">
              Interactive US Funding Map
            </h2>
            <p className="mt-0.5 text-xs text-[#594436]">
              Hover over any state to see live counts, or click a state to open its full hub.
            </p>
          </div>
        ) : null}

        <div
          role="group"
          aria-label="Map shading metric"
          className="inline-flex flex-wrap gap-1 rounded-full border border-[#e4d8c8] bg-[#faf6f0] p-1"
        >
          {METRIC_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setMetric(opt.key)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                metric === opt.key
                  ? "bg-[#231710] text-[#fbf7f2]"
                  : "text-[#594436] hover:text-[#1f140e]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive SVG Canvas + Floating Hover Card */}
      <div
        className="relative mx-auto mt-4 w-full max-w-5xl select-none"
        onMouseLeave={() => setHoveredCode(null)}
      >
        <svg
          viewBox={US_MAP_VIEWBOX}
          role="img"
          aria-label="United States 50-state and DC choropleth map"
          className="h-auto w-full overflow-visible"
        >
          {/* Base State Polygons */}
          <g>
            {US_STATES_SVG_FEATURES.map((feat) => {
              const info = stateByCode.get(feat.code);
              const val = info ? getMetricValue(info, metric) : 0;
              const isHovered = hoveredCode === feat.code;
              const href = info?.href ?? `/grants/states/${feat.name.toLowerCase().replace(/\s+/g, "-")}`;

              return (
                <path
                  key={feat.code}
                  d={feat.d}
                  fill={getFillColor(val)}
                  stroke={isHovered ? "#5c371d" : "#ffffff"}
                  strokeWidth={isHovered ? 1.15 : 0.9}
                  strokeLinejoin="round"
                  tabIndex={0}
                  role="button"
                  aria-label={`${feat.name}: ${info?.stateProgramCount ?? 0} state programs, ${info?.openRfpCount ?? 0} open RFPs, ${info?.localOfficeCount ?? 0} local offices`}
                  className="cursor-pointer outline-none transition-colors duration-150"
                  onMouseEnter={() => setHoveredCode(feat.code)}
                  onFocus={() => setHoveredCode(feat.code)}
                  onBlur={() => setHoveredCode((prev) => (prev === feat.code ? null : prev))}
                  onClick={() => router.push(href)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      router.push(href);
                    }
                  }}
                />
              );
            })}
          </g>

          {/* Clean Thin Border Highlight Overlay for Hovered State */}
          {hoveredFeature ? (
            <path
              d={hoveredFeature.d}
              fill="none"
              stroke="#5c371d"
              strokeWidth={1.25}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              className="pointer-events-none transition-opacity duration-150"
            />
          ) : null}

          {/* Readable 2-Letter Labels inside Larger States */}
          <g className="pointer-events-none">
            {US_STATES_SVG_FEATURES.map((feat) => {
              if (SKIP_INLINE_LABEL.has(feat.code)) return null;
              const info = stateByCode.get(feat.code);
              const val = info ? getMetricValue(info, metric) : 0;
              // Florida panhandle slightly pulls centroid northwest over water
              const xOffset = feat.code === "FL" ? 14 : 0;
              const yOffset = feat.code === "FL" ? 8 : feat.code === "LA" ? -4 : 0;

              return (
                <text
                  key={`lbl-${feat.code}`}
                  x={feat.cx + xOffset}
                  y={feat.cy + yOffset}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={getTextTone(val)}
                  fontSize={11}
                  fontWeight={600}
                  className="font-sans"
                >
                  {feat.code}
                </text>
              );
            })}
          </g>

          {/* Clickable Washington DC Inset Callout (tiny geographic polygon) */}
          {dcFeature && dcState ? (
            <g
              role="button"
              tabIndex={0}
              aria-label={`District of Columbia: ${dcState.stateProgramCount} programs, ${dcState.openRfpCount} open RFPs, ${dcState.localOfficeCount} local offices`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => setHoveredCode("DC")}
              onFocus={() => setHoveredCode("DC")}
              onBlur={() => setHoveredCode((prev) => (prev === "DC" ? null : prev))}
              onClick={() => router.push(dcState.href)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  router.push(dcState.href);
                }
              }}
            >
              <line
                x1={dcFeature.cx}
                y1={dcFeature.cy}
                x2={918}
                y2={292}
                stroke="#8a572a"
                strokeWidth={1}
                strokeDasharray="3 2"
                className="pointer-events-none"
              />
              <circle
                cx={924}
                cy={292}
                r={14}
                fill={getFillColor(dcVal)}
                stroke={hoveredCode === "DC" ? "#5c371d" : "#8a572a"}
                strokeWidth={hoveredCode === "DC" ? 1.5 : 1}
              />
              <text
                x={924}
                y={292}
                textAnchor="middle"
                dominantBaseline="central"
                fill={getTextTone(dcVal)}
                fontSize={10}
                fontWeight={700}
                className="pointer-events-none font-sans"
              >
                DC
              </text>
            </g>
          ) : null}
        </svg>

        {/* Compact Light Floating Hover Tooltip */}
        {hoveredState && tooltipCoords ? (
          <div
            role="status"
            aria-live="polite"
            style={{
              left: `${tooltipCoords.leftPct}%`,
              top: `${tooltipCoords.topPct}%`,
              transform: tooltipCoords.placeBelow
                ? "translate(-50%, 12px)"
                : "translate(-50%, calc(-100% - 10px))",
            }}
            className="pointer-events-none absolute z-20 hidden min-w-[152px] rounded-xl border border-[#cbb8a0] bg-[#ffffff]/95 px-3 py-2 text-[#1f140e] shadow-md backdrop-blur-xs transition-[left,top,transform,opacity] duration-150 ease-out sm:block"
          >
            <p className="text-xs font-semibold text-[#1f140e]">
              {hoveredState.name}
            </p>
            <dl className="mt-1 space-y-0.5 text-[11px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#594436]">Programs</dt>
                <dd className="font-mono font-semibold text-[#1f140e]">
                  {hoveredState.stateProgramCount.toLocaleString("en-US")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#594436]">Open RFPs</dt>
                <dd className="font-mono font-semibold text-[#1f140e]">
                  {hoveredState.openRfpCount.toLocaleString("en-US")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#594436]">Local Offices</dt>
                <dd className="font-mono font-semibold text-[#1f140e]">
                  {hoveredState.localOfficeCount.toLocaleString("en-US")}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </div>

      {/* Compact Mobile Selection Bar (visible when focused/tapped on small screens) */}
      {hoveredState ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e] sm:hidden">
          <div className="flex items-center gap-2">
            <MapPinIcon size={13} className="shrink-0 text-[#8a572a]" />
            <span className="font-semibold">{hoveredState.name}:</span>
            <span className="text-[#594436]">
              {hoveredState.stateProgramCount} programs · {hoveredState.openRfpCount} RFPs · {hoveredState.localOfficeCount} offices
            </span>
          </div>
          <Link
            href={hoveredState.href}
            className="inline-flex items-center gap-1 font-semibold text-[#8a572a]"
          >
            <span>Open</span>
            <ArrowRightIcon size={12} />
          </Link>
        </div>
      ) : null}

      {/* Legend Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#efe4d4] pt-3 text-[11px] text-[#594436]">
        <div className="flex items-center gap-2">
          <span>Fewer</span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {CHOROPLETH_PALETTE.map((hex) => (
              <span
                key={hex}
                style={{ backgroundColor: hex }}
                className="h-3 w-5 rounded-xs border border-[#d6c5af]"
              />
            ))}
          </div>
          <span>More ({METRIC_OPTIONS.find((m) => m.key === metric)?.label})</span>
        </div>

        <span>50 US States + DC · Nationwide federal grants apply across every state</span>
      </div>
    </section>
  );
}
