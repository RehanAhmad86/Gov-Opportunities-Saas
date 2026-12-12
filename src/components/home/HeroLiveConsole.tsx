"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon, CheckCircleIcon, FileListIcon } from "@/components/ui/Icons";
import { HERO_SCENARIOS } from "@/config/categories/hero-scenarios";

export default function HeroLiveConsole() {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [typedText, setTypedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const activeScenario = HERO_SCENARIOS[scenarioIndex];

  useEffect(() => {
    const fullText = activeScenario.typedSummary;
    let timer: ReturnType<typeof setTimeout>;

    if (!isDeleting) {
      if (typedText.length < fullText.length) {
        timer = setTimeout(() => {
          setTypedText(fullText.slice(0, typedText.length + 1));
        }, 22);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 2100);
      }
    } else if (typedText.length > 0) {
      timer = setTimeout(() => {
        setTypedText(fullText.slice(0, typedText.length - 1));
      }, 10);
    } else {
      timer = setTimeout(() => {
        setIsDeleting(false);
        setScenarioIndex((prev) => (prev + 1) % HERO_SCENARIOS.length);
      }, 240);
    }

    return () => clearTimeout(timer);
  }, [typedText, isDeleting, activeScenario.typedSummary]);

  const handleSelectScenario = (idx: number) => {
    setScenarioIndex(idx);
    setTypedText("");
    setIsDeleting(false);
  };

  const progressPct = Math.round(
    (typedText.length / Math.max(1, activeScenario.typedSummary.length)) * 100
  );

  return (
    <div className="animate-hero-float w-full min-w-0 overflow-hidden rounded-2xl border border-[#5a3e2b] bg-[#1a110b] shadow-2xl">
      {/* Compact Window Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#3c291d] bg-[#24170f] px-3.5 py-2">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#b85c43]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#d1975e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#6d9b6f]" />
        </div>

        <span className="hidden truncate font-mono text-[10px] uppercase tracking-widest text-[#decbb7] min-[380px]:inline">
          GRAB GRANT · ELIGIBILITY WORKSPACE
        </span>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#2f2016] px-2.5 py-0.5 text-[10px] font-semibold text-[#e7ba8c]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isDeleting ? "bg-[#d1975e]" : "bg-[#7fb382]"
            }`}
          />
          <span>
            {isDeleting ? "Next..." : progressPct === 100 ? "Verified" : "Matching..."}
          </span>
        </span>
      </div>

      {/* Swipeable Pill Selector Strip on Mobile */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-[#3c291d] bg-[#21150e] px-3 py-2 sm:flex-wrap">
        {HERO_SCENARIOS.map((item, idx) => {
          const isActive = idx === scenarioIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectScenario(idx)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-150 ${
                isActive
                  ? "bg-[#b3743c] text-[#ffffff] shadow-sm"
                  : "bg-[#2f2016] text-[#decbb7] hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              }`}
            >
              {item.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Compact Console Body */}
      <div className="grid grid-cols-1 sm:grid-cols-[148px_1fr]">
        {/* Left Metadata Rail (hidden extra noise on tiny screens, shown sm+) */}
        <div className="hidden flex-col justify-between gap-2.5 border-r border-[#3c291d] bg-[#21150e] p-3.5 sm:flex">
          <div className="min-w-0 space-y-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#c5af99]">
                Audience
              </p>
              <p className="mt-0.5 line-clamp-2 min-h-[2rem] break-words text-xs font-semibold text-[#fbf7f2]">
                {activeScenario.profileTag}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#c5af99]">
                Gov Scope
              </p>
              <p className="mt-0.5 line-clamp-2 min-h-[2rem] break-words text-[11px] font-medium text-[#e7ba8c]">
                {activeScenario.jurisdiction}
              </p>
            </div>

            <ul className="space-y-1 border-t border-[#3c291d] pt-2 text-[11px] text-[#decbb7]">
              <li className="flex items-center gap-1.5">
                <CheckCircleIcon size={12} className="shrink-0 text-[#86b888]" />
                <span>3-Entity Split</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircleIcon size={12} className="shrink-0 text-[#86b888]" />
                <span>Official Links</span>
              </li>
            </ul>
          </div>

          <p className="line-clamp-2 min-h-[2rem] break-words border-t border-[#3c291d] pt-2 text-[10.5px] leading-snug text-[#c5af99]">
            {activeScenario.agencySource}
          </p>
        </div>

        {/* Right Typewriter Stream */}
        <div className="flex min-w-0 flex-col justify-between gap-2.5 bg-[#1a110b] p-3.5 sm:p-4">
          <div className="min-w-0 space-y-2">
            <div className="flex min-h-[1.375rem] items-center justify-between gap-1.5">
              <span className="min-w-0 truncate font-mono text-[10px] font-semibold text-[#e7ba8c]">
                {activeScenario.categoryLabel}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full border border-[#5a3e2b] bg-[#2b1d14] px-2 py-0.5 text-[10px] font-medium text-[#decbb7]">
                {activeScenario.assistanceBadge}
              </span>
            </div>

            <Link
              href={activeScenario.href}
              className="group flex items-center justify-between gap-2 rounded-lg transition-colors hover:text-[#e7ba8c]"
            >
              <div className="grid min-w-0 flex-1 items-center">
                {HERO_SCENARIOS.map((item) => (
                  <span
                    key={item.id}
                    aria-hidden="true"
                    className="invisible pointer-events-none col-start-1 row-start-1 select-none break-words text-sm font-semibold leading-snug sm:text-base"
                  >
                    {item.programTitle}
                  </span>
                ))}
                <h2 className="col-start-1 row-start-1 break-words text-sm font-semibold leading-snug text-[#fbf7f2] group-hover:text-[#e7ba8c] sm:text-base">
                  {activeScenario.programTitle}
                </h2>
              </div>
              <ArrowRightIcon
                size={14}
                className="shrink-0 text-[#d1975e] transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>

            {/* Fixed-Height Responsive Typewriter Box */}
            <div className="grid rounded-xl border border-[#3c291d] bg-[#24170f] p-2.5 text-xs leading-relaxed text-[#f1e5d6] sm:p-3">
              {HERO_SCENARIOS.map((item) => (
                <p
                  key={item.id}
                  aria-hidden="true"
                  className="invisible pointer-events-none col-start-1 row-start-1 select-none"
                >
                  {item.typedSummary}
                </p>
              ))}
              <p className="col-start-1 row-start-1">
                <span>{typedText}</span>
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[#d1975e] align-middle"
                />
              </p>
            </div>

            {/* Compact Checklist */}
            <div className="rounded-xl border border-[#3c291d] bg-[#21150e] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                  <FileListIcon size={12} />
                  <span>Checklist Ready</span>
                </div>
                <Link
                  href={activeScenario.href}
                  className="text-[11px] font-semibold text-[#e7ba8c] hover:underline"
                >
                  Open Track →
                </Link>
              </div>
              <ul className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {activeScenario.checklist.map((doc) => (
                  <li
                    key={doc}
                    className="flex items-center gap-1.5 text-[11px] text-[#decbb7]"
                  >
                    <CheckCircleIcon size={11} className="shrink-0 text-[#d1975e]" />
                    <span className="min-w-0 truncate">{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-[#decbb7]">
              <span>Structured eligibility</span>
              <span className="font-mono font-semibold text-[#e7ba8c]">
                {progressPct}%
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#2f2016]">
              <div
                className="h-full rounded-full bg-[#b3743c] transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
