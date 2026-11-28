"use client";

import { useState } from "react";
import { CheckCircleIcon, FileListIcon } from "@/components/ui/Icons";

interface DocumentChecklistProps {
  slug: string;
  documents: string[];
}

export default function DocumentChecklist({
  slug,
  documents,
}: DocumentChecklistProps) {
  const [checked, setChecked] = useState<Record<number, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = window.localStorage.getItem(`doc-check:${slug}`);
      return saved ? (JSON.parse(saved) as Record<number, boolean>) : {};
    } catch {
      return {};
    }
  });

  if (documents.length === 0) return null;

  const completedCount = documents.filter((_, idx) => Boolean(checked[idx])).length;
  const pct = Math.round((completedCount / documents.length) * 100);

  const toggleItem = (idx: number) => {
    setChecked((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      try {
        window.localStorage.setItem(`doc-check:${slug}`, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  return (
    <section
      id="documents"
      className="scroll-mt-24 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileListIcon size={18} className="shrink-0 text-[#5c371d]" />
          <h2 className="text-lg font-semibold text-[#1f140e]">
            Required Documents Checklist
          </h2>
        </div>
        <span className="rounded-full bg-[#f3ece2] px-3 py-1 text-xs font-semibold text-[#5c371d]">
          {completedCount} of {documents.length} ready ({pct}%)
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#f3ece2]">
        <div
          className="h-full rounded-full bg-[#5c371d] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="mt-4 space-y-2">
        {documents.map((doc, idx) => {
          const isDone = Boolean(checked[idx]);
          return (
            <li key={`${idx}-${doc.slice(0, 24)}`}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                  isDone
                    ? "border-[#cbb8a0] bg-[#faf6f0] text-[#594436]"
                    : "border-[#e4d8c8] bg-[#ffffff] text-[#1f140e] hover:border-[#b3743c]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggleItem(idx)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#5c371d]"
                />
                <span
                  className={`min-w-0 flex-1 break-words text-sm leading-relaxed ${
                    isDone ? "line-through opacity-80" : ""
                  }`}
                >
                  {doc}
                </span>
                {isDone && (
                  <CheckCircleIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-[#5c371d]"
                  />
                )}
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
