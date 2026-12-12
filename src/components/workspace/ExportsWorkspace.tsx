"use client";

import Link from "next/link";
import { useState } from "react";
import PdfDownloadButton from "@/components/exports/PdfDownloadButton";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { PIPELINE_STAGE_LIST, type ExportLogDTO, type PipelineItemDTO } from "@/types/workspace";

interface QuotaSummary {
  pdfBriefsUsed: number;
  pdfBriefsMax: number;
  pdfReportsUsed: number;
  pdfReportsMax: number;
  pdfComparesUsed: number;
  pdfComparesMax: number;
  compareMaxItems: number;
  windowEndsAt: string;
}

interface ExportsWorkspaceProps {
  initialLogs: ExportLogDTO[];
  initialQuotas: QuotaSummary;
  pipelineItems: PipelineItemDTO[];
}

function formatLimit(used: number, max: number): string {
  if (max === 0) return "Locked";
  if (max === -1) return `${used} / ∞`;
  return `${used} / ${max}`;
}

export default function ExportsWorkspace({
  initialLogs,
  initialQuotas,
  pipelineItems,
}: ExportsWorkspaceProps) {
  const [logs, setLogs] = useState<ExportLogDTO[]>(initialLogs);
  const [quotas, setQuotas] = useState<QuotaSummary>(initialQuotas);
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [includeNotes, setIncludeNotes] = useState(true);
  const [briefTargetId, setBriefTargetId] = useState<string>(
    pipelineItems[0]?.id ?? ""
  );
  const [compareIds, setCompareIds] = useState<string[]>(
    pipelineItems.slice(0, 2).map((p) => p.id)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function refreshHistory() {
    try {
      const res = await fetch("/api/exports/logs");
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        logs?: ExportLogDTO[];
        quotas?: {
          pdfBriefsUsed: number;
          pdfBriefsMax: number;
          pdfReportsUsed: number;
          pdfReportsMax: number;
          pdfComparesUsed: number;
          pdfComparesMax: number;
          windowEndsAt: string;
        };
      };
      if (data.ok && data.logs) setLogs(data.logs);
      if (data.ok && data.quotas) {
        setQuotas((prev) => ({
          ...prev,
          ...data.quotas,
        }));
      }
    } catch {
      // ignore silent refresh failure
    }
  }

  function toggleCompareId(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= quotas.compareMaxItems) return prev;
      return [...prev, id];
    });
  }

  const pipelineUrl = `/api/exports/pdf/pipeline?includeNotes=${
    includeNotes ? "true" : "false"
  }${selectedStage !== "all" ? `&stages=${encodeURIComponent(selectedStage)}` : ""}`;

  const compareUrl = `/api/exports/pdf/compare?ids=${encodeURIComponent(
    compareIds.join(",")
  )}`;

  const briefUrl = briefTargetId
    ? `/api/exports/pdf/opportunity/${encodeURIComponent(briefTargetId)}`
    : "/api/exports/pdf/opportunity/invalid";

  return (
    <div className="space-y-6">
      {/* Quota Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <p className="text-xs font-medium text-[#594436]">
            Single-Grant Briefs (Basic+)
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {formatLimit(quotas.pdfBriefsUsed, quotas.pdfBriefsMax)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <p className="text-xs font-medium text-[#594436]">
            Pipeline Reports (Pro+)
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {formatLimit(quotas.pdfReportsUsed, quotas.pdfReportsMax)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <p className="text-xs font-medium text-[#594436]">
            Compare Matrices (Pro+)
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {formatLimit(quotas.pdfComparesUsed, quotas.pdfComparesMax)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <p className="text-xs font-medium text-[#594436]">Monthly Reset</p>
          <p className="mt-1 text-base font-bold text-[#8a572a]">
            {new Date(quotas.windowEndsAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950"
        >
          <span>{errorMsg}</span>
          <Link href="/grants/pricing" className="font-semibold text-[#8a572a] underline">
            Upgrade Membership Tier →
          </Link>
        </div>
      ) : null}

      {/* Four Clean Export Generators */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {/* 1. Single-Grant Packet */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
              Template 1 • Basic+
            </p>
            <h2 className="mt-1 text-base font-semibold text-[#1f140e]">
              Single-Grant Readiness Packet
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#594436]">
              Printable dossier with official portal links, eligibility rules,
              loan-vs-grant notice, checkbox document list, and appeal steps.
            </p>

            {pipelineItems.length > 0 ? (
              <div className="mt-4">
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Select Saved Grant
                </label>
                <select
                  value={briefTargetId}
                  onChange={(e) => setBriefTargetId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                >
                  {pipelineItems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="mt-4 text-xs text-[#594436]">
                Save any grant first or export directly from any catalog page.
              </p>
            )}
          </div>

          <div className="mt-5">
            <PdfDownloadButton
              endpointUrl={briefUrl}
              label="Download Readiness Packet PDF"
              variant="secondary"
              fullWidth
              disabled={!briefTargetId}
              onErrorMsg={setErrorMsg}
              onSuccess={() => void refreshHistory()}
            />
          </div>
        </div>

        {/* 2. Pipeline Status Report */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
              Template 2 • Professional+
            </p>
            <h2 className="mt-1 text-base font-semibold text-[#1f140e]">
              Application Pipeline Report
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#594436]">
              Clean multi-page portfolio report showing KPI totals, upcoming
              deadlines, checklist counts, and clickable official links.
            </p>

            <div className="mt-4 space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Filter by Stage
                </label>
                <select
                  value={selectedStage}
                  onChange={(e) => setSelectedStage(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                >
                  <option value="all">All Saved Stages</option>
                  {PIPELINE_STAGE_LIST.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
                <input
                  type="checkbox"
                  checked={includeNotes}
                  onChange={(e) => setIncludeNotes(e.target.checked)}
                />
                <span>Include saved planning notes</span>
              </label>
            </div>
          </div>

          <div className="mt-5">
            <PdfDownloadButton
              endpointUrl={pipelineUrl}
              label="Export Pipeline Report PDF"
              variant="primary"
              fullWidth
              onErrorMsg={setErrorMsg}
              onSuccess={() => void refreshHistory()}
            />
          </div>
        </div>

        {/* 3. Side-by-Side Comparison */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
              Template 3 • Professional+
            </p>
            <h2 className="mt-1 text-base font-semibold text-[#1f140e]">
              Side-by-Side Comparison Matrix
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#594436]">
              Landscape decision table comparing 2 to {quotas.compareMaxItems}{" "}
              programs across agency, benefit range, deadline, and doc rules.
            </p>

            {pipelineItems.length >= 2 ? (
              <div className="mt-3 max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-2.5">
                {pipelineItems.map((p) => {
                  const checked = compareIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-2 text-xs text-[#1f140e]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCompareId(p.id)}
                      />
                      <span className="truncate">{p.title}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-xs text-[#594436]">
                Save at least 2 grants in{" "}
                <Link href="/grants/finder" className="font-semibold text-[#8a572a] underline">
                  Aid &amp; Grant Matcher
                </Link>{" "}
                to build a comparison sheet.
              </p>
            )}
          </div>

          <div className="mt-5">
            <PdfDownloadButton
              endpointUrl={compareUrl}
              label={`Export Comparison PDF (${compareIds.length} selected)`}
              variant="outline"
              fullWidth
              disabled={compareIds.length < 2}
              onErrorMsg={setErrorMsg}
              onSuccess={() => void refreshHistory()}
            />
          </div>
        </div>

        {/* 4. Document Readiness Checklist */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
              Template 4 • Basic+
            </p>
            <h2 className="mt-1 text-base font-semibold text-[#1f140e]">
              Document Readiness Checklist
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#594436]">
              Printable breakdown of all ticked (ready) and missing documents,
              custom fields, target grants, and expiration dates.
            </p>

            <div className="mt-4">
              <Link
                href="/dashboard/readiness"
                className="text-xs font-semibold text-[#8a572a] hover:underline"
              >
                Edit custom documents &amp; take quiz →
              </Link>
            </div>
          </div>

          <div className="mt-5">
            <PdfDownloadButton
              endpointUrl="/api/exports/pdf/readiness"
              label="Export Readiness PDF"
              variant="outline"
              fullWidth
              onErrorMsg={setErrorMsg}
              onSuccess={() => void refreshHistory()}
            />
          </div>
        </div>
      </div>

      {/* Audit History Table */}
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#1f140e]">
              Recent PDF Export Log
            </h2>
            <p className="text-xs text-[#594436]">
              Audit record of server-generated PDF packets (retention: 365 days, zero sensitive PII stored).
            </p>
          </div>
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8a572a] hover:underline"
          >
            <span>Manage Plan Quotas</span>
            <ArrowRightIcon size={12} />
          </Link>
        </div>

        {logs.length === 0 ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#faf6f0] px-4 py-3 text-xs text-[#594436]">
            <ShieldCheckIcon size={15} className="shrink-0 text-[#8a572a]" />
            <span>
              No PDF exports generated yet. Use any export button above, inside My Pipeline, or on a program detail page.
            </span>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e4d8c8] text-[11px] uppercase tracking-wider text-[#594436]">
                  <th className="py-2 pr-4">Template</th>
                  <th className="py-2 pr-4">Summary &amp; Filename</th>
                  <th className="py-2 pr-4">Items</th>
                  <th className="py-2 pr-4">Size</th>
                  <th className="py-2">Generated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e7da]">
                {logs.map((log) => (
                  <tr key={log.id} className="text-[#1f140e]">
                    <td className="py-2.5 pr-4 font-semibold capitalize">
                      {log.templateType}
                    </td>
                    <td className="py-2.5 pr-4">
                      <p className="font-medium">{log.titleSummary}</p>
                      <p className="text-[11px] text-[#594436]">
                        {log.filename}
                        {log.filtersSummary ? ` • ${log.filtersSummary}` : ""}
                      </p>
                    </td>
                    <td className="py-2.5 pr-4">{log.itemCount}</td>
                    <td className="py-2.5 pr-4">
                      {Math.max(1, Math.round(log.byteSize / 1024))} KB
                    </td>
                    <td className="py-2.5 text-[#594436]">
                      {new Date(log.createdAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
