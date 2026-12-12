import PDFDocument from "pdfkit";
import { getRegisteredCategoryByCode } from "@/config/categories/category-registry";
import { getAppealGuideForCategory } from "@/config/compliance/appeal-windows";
import { formatCompactUsd, isSafeHttpUrl } from "@/lib/formatting/display";
import type { PipelineItemDoc, PipelineStage } from "@/models/PipelineItem";
import type { OpportunityDoc } from "@/models/Opportunity";
import type { PlanTier } from "@/models/User";
import type { DocumentReadinessDTO } from "@/types/workspace";

const STAGE_LABEL_MAP: Record<PipelineStage, string> = {
  shortlisted: "Shortlisted",
  checking_eligibility: "Checking Rules",
  gathering_docs: "Gathering Docs",
  in_progress: "Drafting",
  submitted: "Submitted",
  waitlisted: "Waitlisted",
  awarded: "Awarded",
  archived: "Denied / Archived",
};

const PRIORITY_LABEL_MAP: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

// Pure monochrome print palette — zero decorative coloring
const PALETTE = {
  ink: "#111111",
  muted: "#444444",
  faint: "#666666",
  headerBg: "#F3F3F3",
  boxTint: "#FAFAFA",
  border: "#CCCCCC",
  borderLight: "#E2E2E2",
  white: "#FFFFFF",
};

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";

/**
 * Normalizes strings for PDFKit's built-in WinAnsi Helvetica fonts so there
 * are zero missing-glyph boxes, broken Unicode symbols, or control-char glitches.
 */
export function sanitizePdfText(raw: string | null | undefined): string {
  if (!raw) return "";
  return String(raw)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, "  ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2192/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/\u2264/g, "<=")
    .replace(/\u2265/g, ">=")
    .replace(/\u00B1/g, "+/-")
    .replace(/\u221E/g, "Unlimited")
    .replace(/[\u2022\u25CF]/g, "-")
    .replace(/[\u2713\u2714\u2611]/g, "[x]")
    .replace(/\u2610/g, "[ ]")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/[ \f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Ensures long unbroken strings (such as deep .gov URLs with no spaces) wrap cleanly
 * inside bounded boxes instead of overflowing column edges.
 */
function wrapBreakableText(raw: string, maxTokenLen = 80): string {
  const clean = sanitizePdfText(raw);
  if (!clean) return "";

  return clean
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part) || part.length <= maxTokenLen) {
        return part;
      }
      const withPunctBreaks = part.replace(/([/?&=])(?=\S)/g, "$1 ");
      return withPunctBreaks
        .split(" ")
        .map((sub) => {
          if (sub.length <= maxTokenLen) return sub;
          const chunks: string[] = [];
          for (let i = 0; i < sub.length; i += maxTokenLen) {
            chunks.push(sub.slice(i, i + maxTokenLen));
          }
          return chunks.join(" ");
        })
        .join(" ");
    })
    .join("");
}

function formatUtcDate(value: Date | string | null | undefined): string {
  if (!value) return "Not set";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Not set";
  return d.toISOString().slice(0, 10);
}

function formatAmountDisplay(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "Varies / Not specified";
  }
  const num = Number(value);
  return num >= 1_000_000 ? formatCompactUsd(num) : `$${Math.round(num).toLocaleString("en-US")}`;
}

function formatHumanEnum(
  raw: string | null | undefined,
  fallback = "Not specified"
): string {
  if (!raw) return fallback;
  const cleaned = String(raw).replace(/_/g, " ").trim();
  if (!cleaned) return fallback;
  return cleaned.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

export function sanitizeDownloadFilename(raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const trimmed = base.slice(0, 96) || "grabgrant-export";
  return trimmed.endsWith(".pdf") ? trimmed : `${trimmed}.pdf`;
}

function splitLongParagraphs(text: string, maxChunkChars = 580): string[] {
  const clean = sanitizePdfText(text);
  if (!clean) return [];
  const rawParas = clean
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const para of rawParas) {
    if (para.length <= maxChunkChars) {
      chunks.push(para);
      continue;
    }
    const sentences = para.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [para];
    let current = "";
    for (const s of sentences) {
      const piece = s.trim();
      if (!piece) continue;
      if (!current) {
        current = piece;
      } else if (current.length + 1 + piece.length <= maxChunkChars) {
        current += " " + piece;
      } else {
        chunks.push(current);
        current = piece;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

interface TextMeasureOpts {
  width: number;
  font?: string;
  fontSize?: number;
  lineGap?: number;
}

interface TableColumnSpec {
  key: string;
  header: string;
  width: number;
  align?: "left" | "right" | "center";
}

interface TableRowSpec {
  cells: Record<string, string>;
}

/**
 * Simple, compact monochrome PDF layout coordinator.
 * All rows/cards/paragraphs are measured before drawing so text never overlaps or clips.
 */
class PdfLayoutEngine {
  readonly doc: PDFKit.PDFDocument;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly contentWidth: number;
  readonly bottomLimit: number;
  readonly generatedDateIso: string;

  constructor(options: { landscape?: boolean; title: string }) {
    const landscape = Boolean(options.landscape);
    const margins = landscape
      ? { top: 34, bottom: 42, left: 36, right: 36 }
      : { top: 36, bottom: 42, left: 36, right: 36 };

    this.doc = new PDFDocument({
      size: "LETTER",
      layout: landscape ? "landscape" : "portrait",
      margins,
      bufferPages: true,
      info: {
        Title: sanitizePdfText(options.title),
        Author: "GrabGrant",
        Creator: "GrabGrant Export",
      },
    });

    this.left = margins.left;
    this.right = this.doc.page.width - margins.right;
    this.top = margins.top;
    this.contentWidth = this.doc.page.width - margins.left - margins.right;
    this.bottomLimit = this.doc.page.height - margins.bottom;
    this.generatedDateIso = new Date().toISOString().slice(0, 10);
  }

  measure(text: string, opts: TextMeasureOpts): number {
    const font = opts.font ?? FONT_REGULAR;
    const fontSize = opts.fontSize ?? 9;
    const lineGap = opts.lineGap ?? 1.5;
    this.doc.font(font).fontSize(fontSize);
    const cleaned = sanitizePdfText(text);
    if (!cleaned) return 0;
    return this.doc.heightOfString(cleaned, {
      width: Math.max(20, opts.width),
      lineGap,
    });
  }

  addNewPage(): void {
    this.doc.addPage();
    this.doc.x = this.left;
    this.doc.y = this.top;
  }

  ensureSpace(requiredHeight: number, onNewPage?: () => void): boolean {
    if (this.doc.y + requiredHeight <= this.bottomLimit) {
      return false;
    }
    this.addNewPage();
    if (onNewPage) onNewPage();
    return true;
  }

  /**
   * Compact black-and-white header: document title + single meta line + thin hairline rule.
   */
  drawHeader(params: { title: string; metaLine: string }): void {
    const doc = this.doc;
    doc.x = this.left;
    doc.y = this.top;

    doc
      .font(FONT_BOLD)
      .fontSize(14)
      .fillColor(PALETTE.ink)
      .text(sanitizePdfText(params.title), this.left, doc.y, {
        width: this.contentWidth,
        lineGap: 1.5,
      });

    doc.y += 2;
    doc
      .font(FONT_REGULAR)
      .fontSize(8.5)
      .fillColor(PALETTE.muted)
      .text(sanitizePdfText(params.metaLine), this.left, doc.y, {
        width: this.contentWidth,
        lineGap: 1.5,
      });

    const ruleY = doc.y + 5;
    doc
      .moveTo(this.left, ruleY)
      .lineTo(this.right, ruleY)
      .lineWidth(1)
      .strokeColor(PALETTE.ink)
      .stroke();
    doc.y = ruleY + 8;
  }

  drawSectionHeading(title: string, minFollowingSpace = 34): void {
    this.ensureSpace(20 + minFollowingSpace);
    const startY = this.doc.y;
    this.doc
      .font(FONT_BOLD)
      .fontSize(10)
      .fillColor(PALETTE.ink)
      .text(sanitizePdfText(title), this.left, startY, {
        width: this.contentWidth,
      });

    const ruleY = this.doc.y + 2;
    this.doc
      .moveTo(this.left, ruleY)
      .lineTo(this.right, ruleY)
      .lineWidth(0.5)
      .strokeColor(PALETTE.border)
      .stroke();
    this.doc.y = ruleY + 6;
  }

  /**
   * Single compact bordered monochrome summary bar (zero multi-card colored clutter).
   */
  drawSummaryBar(summaryText: string): void {
    const text = sanitizePdfText(summaryText);
    const h = this.measure(text, {
      width: this.contentWidth - 14,
      font: FONT_BOLD,
      fontSize: 8.5,
      lineGap: 1.5,
    });
    const boxH = h + 10;
    this.ensureSpace(boxH + 6);
    const startY = this.doc.y;

    this.doc
      .save()
      .rect(this.left, startY, this.contentWidth, boxH)
      .fillAndStroke(PALETTE.boxTint, PALETTE.border)
      .restore();

    this.doc
      .font(FONT_BOLD)
      .fontSize(8.5)
      .fillColor(PALETTE.ink)
      .text(text, this.left + 7, startY + 5, {
        width: this.contentWidth - 14,
        lineGap: 1.5,
      });

    this.doc.x = this.left;
    this.doc.y = startY + boxH + 8;
  }

  drawKeyValueGrid(
    pairs: Array<{ label: string; value: string; link?: string | null }>,
    cols = 2
  ): void {
    if (pairs.length === 0) return;
    const colCount = Math.max(1, cols);
    const gap = 6;
    const colW = (this.contentWidth - gap * (colCount - 1)) / colCount;
    const padX = 7;
    const padY = 5;
    const innerW = colW - padX * 2;

    for (let i = 0; i < pairs.length; i += colCount) {
      const rowPairs = pairs.slice(i, i + colCount);
      let rowH = 0;

      const prepared = rowPairs.map((p) => {
        const labelText = sanitizePdfText(p.label).toUpperCase();
        const valueText = wrapBreakableText(
          p.value || "Not specified",
          Math.max(24, Math.floor(innerW / 5))
        );
        const hLabel = this.measure(labelText, {
          width: innerW,
          font: FONT_BOLD,
          fontSize: 6.8,
          lineGap: 1,
        });
        const hVal = this.measure(valueText, {
          width: innerW,
          font: FONT_REGULAR,
          fontSize: 8.5,
          lineGap: 1.3,
        });
        const cellH = padY * 2 + hLabel + 2 + hVal;
        if (cellH > rowH) rowH = cellH;
        return { labelText, valueText, link: p.link };
      });

      this.ensureSpace(rowH + 3);
      const startY = this.doc.y;

      prepared.forEach((cell, idx) => {
        const x = this.left + idx * (colW + gap);
        this.doc
          .save()
          .rect(x, startY, colW, rowH)
          .fillAndStroke(PALETTE.white, PALETTE.borderLight)
          .restore();

        this.doc
          .font(FONT_BOLD)
          .fontSize(6.8)
          .fillColor(PALETTE.faint)
          .text(cell.labelText, x + padX, startY + padY, {
            width: innerW,
            lineGap: 1,
          });

        const valY = this.doc.y + 2;
        const safeLink = isSafeHttpUrl(cell.link) ? cell.link : null;
        this.doc
          .font(FONT_REGULAR)
          .fontSize(8.5)
          .fillColor(PALETTE.ink)
          .text(cell.valueText, x + padX, valY, {
            width: innerW,
            lineGap: 1.3,
            link: safeLink ?? undefined,
            underline: Boolean(safeLink),
          });
      });

      this.doc.x = this.left;
      this.doc.y = startY + rowH + 4;
    }
    this.doc.y += 4;
  }

  /**
   * Neutral monochrome bordered note block (no colored banners).
   */
  drawNoteBox(title: string, lines: string[]): void {
    const cleanLines = lines.map((l) => sanitizePdfText(l)).filter(Boolean);
    if (cleanLines.length === 0) return;

    const padX = 9;
    const padY = 6;
    const innerW = this.contentWidth - padX * 2;

    const titleText = sanitizePdfText(title);
    const titleH = this.measure(titleText, {
      width: innerW,
      font: FONT_BOLD,
      fontSize: 8.8,
      lineGap: 1.3,
    });

    const lineHeights = cleanLines.map((l) =>
      this.measure(l, {
        width: innerW,
        font: FONT_REGULAR,
        fontSize: 8.4,
        lineGap: 1.5,
      })
    );
    const bodyH =
      lineHeights.reduce((a, b) => a + b, 0) +
      Math.max(0, cleanLines.length - 1) * 3;
    const boxH = padY * 2 + titleH + 3 + bodyH;

    if (boxH <= this.bottomLimit - this.top - 10) {
      this.ensureSpace(boxH + 4);
      const startY = this.doc.y;
      this.doc
        .save()
        .rect(this.left, startY, this.contentWidth, boxH)
        .fillAndStroke(PALETTE.boxTint, PALETTE.border)
        .rect(this.left, startY, 2.5, boxH)
        .fill(PALETTE.ink)
        .restore();

      this.doc
        .font(FONT_BOLD)
        .fontSize(8.8)
        .fillColor(PALETTE.ink)
        .text(titleText, this.left + padX, startY + padY, {
          width: innerW,
          lineGap: 1.3,
        });

      let cy = this.doc.y + 3;
      for (const line of cleanLines) {
        this.doc
          .font(FONT_REGULAR)
          .fontSize(8.4)
          .fillColor(PALETTE.ink)
          .text(line, this.left + padX, cy, {
            width: innerW,
            lineGap: 1.5,
          });
        cy = this.doc.y + 3;
      }

      this.doc.x = this.left;
      this.doc.y = startY + boxH + 7;
    } else {
      this.drawFlowingParagraphs([titleText, ...cleanLines]);
    }
  }

  drawFlowingParagraphs(
    paragraphs: string[],
    opts?: { fontSize?: number; bullet?: boolean }
  ): void {
    const fontSize = opts?.fontSize ?? 8.8;
    const isBullet = Boolean(opts?.bullet);
    const indent = isBullet ? 10 : 0;
    const textWidth = this.contentWidth - indent;

    for (const raw of paragraphs) {
      const chunks = splitLongParagraphs(raw, 560);
      for (const chunk of chunks) {
        const display = isBullet ? `-  ${chunk}` : chunk;
        const h = this.measure(display, {
          width: textWidth,
          font: FONT_REGULAR,
          fontSize,
          lineGap: 1.8,
        });
        this.ensureSpace(h + 3);
        const startY = this.doc.y;
        this.doc
          .font(FONT_REGULAR)
          .fontSize(fontSize)
          .fillColor(PALETTE.ink)
          .text(display, this.left + indent, startY, {
            width: textWidth,
            lineGap: 1.8,
          });
        this.doc.x = this.left;
        this.doc.y = this.doc.y + 4;
      }
    }
  }

  drawChecklist(
    items: Array<{ label: string; required?: boolean; completed?: boolean }>
  ): void {
    if (items.length === 0) {
      this.drawFlowingParagraphs([
        "No checklist items recorded yet. Confirm required documents on the official portal.",
      ]);
      return;
    }

    const boxSize = 8.5;
    const padY = 4;
    const labelX = this.left + 17;
    const labelW = this.contentWidth - 20;

    for (const item of items) {
      const suffix = item.required ? " (Required)" : "";
      const labelText = sanitizePdfText(item.label) + suffix;
      const h = this.measure(labelText, {
        width: labelW,
        font: FONT_REGULAR,
        fontSize: 8.6,
        lineGap: 1.5,
      });
      const rowH = Math.max(15, h + padY * 2);

      this.ensureSpace(rowH + 1);
      const startY = this.doc.y;

      this.doc
        .moveTo(this.left, startY + rowH)
        .lineTo(this.right, startY + rowH)
        .lineWidth(0.35)
        .strokeColor(PALETTE.borderLight)
        .stroke();

      const boxY = startY + padY + 1;
      this.doc.save();
      this.doc
        .rect(this.left + 2, boxY, boxSize, boxSize)
        .lineWidth(0.8)
        .strokeColor(PALETTE.ink)
        .stroke();
      if (item.completed) {
        this.doc
          .moveTo(this.left + 3.8, boxY + 4.4)
          .lineTo(this.left + 5.7, boxY + 6.7)
          .lineTo(this.left + 8.8, boxY + 2.2)
          .lineWidth(1.2)
          .strokeColor(PALETTE.ink)
          .stroke();
      }
      this.doc.restore();

      this.doc
        .font(FONT_REGULAR)
        .fontSize(8.6)
        .fillColor(item.completed ? PALETTE.faint : PALETTE.ink)
        .text(labelText, labelX, startY + padY, {
          width: labelW,
          lineGap: 1.5,
        });

      this.doc.x = this.left;
      this.doc.y = startY + rowH + 1;
    }
    this.doc.y += 5;
  }

  /**
   * Renders full-width horizontal pipeline line-item row so long grant titles, agencies,
   * URLs, and notes flow cleanly across 540pt width without cramming vertical skinny columns.
   */
  drawHorizontalPipelineRow(params: {
    indexLabel: string;
    title: string;
    rightBadgeText: string;
    metaLine: string;
    portalUrl?: string | null;
    portalRef?: string;
    notes?: string;
  }): void {
    const padX = 7;
    const padY = 5.5;
    const innerW = this.contentWidth - padX * 2;
    const rightColW = 148;
    const leftTitleW = innerW - rightColW - 8;

    const titleText = sanitizePdfText(`${params.indexLabel}. ${params.title}`);
    const rightText = sanitizePdfText(params.rightBadgeText);
    const metaText = sanitizePdfText(params.metaLine);

    const safeUrl = isSafeHttpUrl(params.portalUrl) ? params.portalUrl : null;
    const urlLineText = safeUrl
      ? wrapBreakableText(
          `Portal: ${safeUrl}${params.portalRef ? `  |  Ref #: ${params.portalRef}` : ""}`,
          105
        )
      : params.portalRef
        ? sanitizePdfText(`Ref #: ${params.portalRef}`)
        : "";

    const notesChunks = params.notes
      ? splitLongParagraphs(`Notes: ${params.notes}`, 680)
      : [];

    const hTitle = this.measure(titleText, {
      width: leftTitleW,
      font: FONT_BOLD,
      fontSize: 9.2,
      lineGap: 1.4,
    });
    const hRight = this.measure(rightText, {
      width: rightColW,
      font: FONT_BOLD,
      fontSize: 8.6,
      lineGap: 1.4,
    });
    const headerRowH = Math.max(hTitle, hRight);

    const hMeta = this.measure(metaText, {
      width: innerW,
      font: FONT_REGULAR,
      fontSize: 8,
      lineGap: 1.4,
    });
    const hUrl = urlLineText
      ? this.measure(urlLineText, {
          width: innerW,
          font: FONT_REGULAR,
          fontSize: 7.7,
          lineGap: 1.3,
        })
      : 0;
    const hNotes = notesChunks.reduce(
      (sum, c) =>
        sum +
        this.measure(c, {
          width: innerW,
          font: FONT_REGULAR,
          fontSize: 7.9,
          lineGap: 1.4,
        }) +
        2,
      0
    );

    const totalH =
      padY * 2 +
      headerRowH +
      3 +
      hMeta +
      (hUrl > 0 ? 3 + hUrl : 0) +
      (hNotes > 0 ? 3 + hNotes : 0);

    // If fits on a page cleanly, keep atomic; otherwise split cleanly across page
    if (totalH <= this.bottomLimit - this.top - 8) {
      this.ensureSpace(totalH + 4);
      const startY = this.doc.y;

      this.doc
        .save()
        .rect(this.left, startY, this.contentWidth, totalH)
        .fillAndStroke(PALETTE.white, PALETTE.border)
        .restore();

      // Header row: left title + right stage/amount
      this.doc
        .font(FONT_BOLD)
        .fontSize(9.2)
        .fillColor(PALETTE.ink)
        .text(titleText, this.left + padX, startY + padY, {
          width: leftTitleW,
          lineGap: 1.4,
        });

      this.doc
        .font(FONT_BOLD)
        .fontSize(8.6)
        .fillColor(PALETTE.ink)
        .text(rightText, this.left + padX + leftTitleW + 8, startY + padY, {
          width: rightColW,
          align: "right",
          lineGap: 1.4,
        });

      let cy = startY + padY + headerRowH + 3;

      this.doc
        .font(FONT_REGULAR)
        .fontSize(8)
        .fillColor(PALETTE.muted)
        .text(metaText, this.left + padX, cy, {
          width: innerW,
          lineGap: 1.4,
        });
      cy = this.doc.y + 3;

      if (urlLineText) {
        this.doc
          .font(FONT_REGULAR)
          .fontSize(7.7)
          .fillColor(PALETTE.ink)
          .text(urlLineText, this.left + padX, cy, {
            width: innerW,
            lineGap: 1.3,
            link: safeUrl ?? undefined,
            underline: Boolean(safeUrl),
          });
        cy = this.doc.y + 3;
      }

      if (notesChunks.length > 0) {
        for (const chunk of notesChunks) {
          this.doc
            .font(FONT_REGULAR)
            .fontSize(7.9)
            .fillColor(PALETTE.ink)
            .text(chunk, this.left + padX, cy, {
              width: innerW,
              lineGap: 1.4,
            });
          cy = this.doc.y + 2;
        }
      }

      this.doc.x = this.left;
      this.doc.y = startY + totalH + 5;
      return;
    }

    // Ultra-long item fallback (> full page height): draw heading + meta + flowing notes safely
    this.ensureSpace(50);
    this.doc
      .font(FONT_BOLD)
      .fontSize(9.5)
      .fillColor(PALETTE.ink)
      .text(`${titleText} (${rightText})`, this.left, this.doc.y, {
        width: this.contentWidth,
      });
    this.doc.y += 2;
    this.doc
      .font(FONT_REGULAR)
      .fontSize(8)
      .fillColor(PALETTE.muted)
      .text(metaText, this.left, this.doc.y, { width: this.contentWidth });
    if (urlLineText) {
      this.doc.y += 2;
      this.doc
        .font(FONT_REGULAR)
        .fontSize(7.8)
        .fillColor(PALETTE.ink)
        .text(urlLineText, this.left, this.doc.y, {
          width: this.contentWidth,
          link: safeUrl ?? undefined,
          underline: Boolean(safeUrl),
        });
    }
    if (notesChunks.length > 0) {
      this.doc.y += 3;
      this.drawFlowingParagraphs(notesChunks, { fontSize: 8 });
    }
    this.doc.y += 4;
  }

  drawTable(
    columns: TableColumnSpec[],
    rows: TableRowSpec[],
    opts?: { emptyMessage?: string; fontSize?: number }
  ): void {
    if (rows.length === 0) {
      this.drawFlowingParagraphs([
        opts?.emptyMessage || "No records matched this table.",
      ]);
      return;
    }

    const totalAssignedW = columns.reduce((s, c) => s + c.width, 0);
    const scale = totalAssignedW > 0 ? this.contentWidth / totalAssignedW : 1;
    const cols = columns.map((c) => ({ ...c, width: c.width * scale }));

    const fontSize = opts?.fontSize ?? 8;
    const padX = 5;
    const padY = 4.5;

    const drawHeaderRow = (): number => {
      let headerH = 19;
      for (const col of cols) {
        const h = this.measure(col.header, {
          width: col.width - padX * 2,
          font: FONT_BOLD,
          fontSize: 7.8,
          lineGap: 1.2,
        });
        if (h + padY * 2 > headerH) headerH = h + padY * 2;
      }

      this.ensureSpace(headerH + 18);
      const y0 = this.doc.y;
      this.doc
        .save()
        .rect(this.left, y0, this.contentWidth, headerH)
        .fillAndStroke(PALETTE.headerBg, PALETTE.border)
        .restore();

      let x = this.left;
      for (const col of cols) {
        this.doc
          .font(FONT_BOLD)
          .fontSize(7.8)
          .fillColor(PALETTE.ink)
          .text(sanitizePdfText(col.header), x + padX, y0 + padY, {
            width: col.width - padX * 2,
            align: col.align ?? "left",
            lineGap: 1.2,
          });
        x += col.width;
      }

      this.doc.x = this.left;
      this.doc.y = y0 + headerH;
      return headerH;
    };

    drawHeaderRow();

    rows.forEach((row) => {
      const cellTexts: Record<string, string> = {};
      let cellsMaxH = 0;

      for (const col of cols) {
        const innerW = Math.max(24, col.width - padX * 2);
        const maxCharsPerLine = Math.max(14, Math.floor(innerW / 4.6));
        const wrapped = wrapBreakableText(row.cells[col.key] ?? "-", maxCharsPerLine);
        cellTexts[col.key] = wrapped || "-";

        const h = this.measure(cellTexts[col.key], {
          width: innerW,
          font: FONT_REGULAR,
          fontSize,
          lineGap: 1.4,
        });
        if (h > cellsMaxH) cellsMaxH = h;
      }

      const totalRowH = padY * 2 + cellsMaxH;
      if (totalRowH <= this.bottomLimit - this.top - 22) {
        this.ensureSpace(totalRowH, () => {
          drawHeaderRow();
        });
      }

      const startY = this.doc.y;
      this.doc
        .save()
        .rect(this.left, startY, this.contentWidth, totalRowH)
        .fillAndStroke(PALETTE.white, PALETTE.borderLight)
        .restore();

      let vx = this.left;
      for (let c = 0; c < cols.length - 1; c++) {
        vx += cols[c].width;
        this.doc
          .moveTo(vx, startY)
          .lineTo(vx, startY + totalRowH)
          .lineWidth(0.35)
          .strokeColor(PALETTE.borderLight)
          .stroke();
      }

      let x = this.left;
      for (const col of cols) {
        this.doc
          .font(FONT_REGULAR)
          .fontSize(fontSize)
          .fillColor(PALETTE.ink)
          .text(cellTexts[col.key], x + padX, startY + padY, {
            width: Math.max(24, col.width - padX * 2),
            align: col.align ?? "left",
            lineGap: 1.4,
          });
        x += col.width;
      }

      this.doc.x = this.left;
      this.doc.y = startY + totalRowH;
    });

    this.doc.y += 8;
  }

  async finalizeToBuffer(): Promise<Buffer> {
    const footerText = `GrabGrant Personal Export  |  ${this.generatedDateIso}  |  Verify details on official agency portals.`;

    const range = this.doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      this.doc.switchToPage(i);
      const prevBottom = this.doc.page.margins.bottom;
      this.doc.page.margins.bottom = 0;

      const lineY = this.doc.page.height - 30;
      const textY = this.doc.page.height - 23;

      this.doc
        .moveTo(this.left, lineY)
        .lineTo(this.right, lineY)
        .lineWidth(0.4)
        .strokeColor(PALETTE.border)
        .stroke();

      this.doc
        .font(FONT_REGULAR)
        .fontSize(7.2)
        .fillColor(PALETTE.faint)
        .text(footerText, this.left, textY, {
          width: this.contentWidth - 70,
          lineBreak: false,
        });

      this.doc
        .font(FONT_REGULAR)
        .fontSize(7.2)
        .fillColor(PALETTE.faint)
        .text(`Page ${i + 1} of ${range.count}`, this.right - 66, textY, {
          width: 66,
          align: "right",
          lineBreak: false,
        });

      this.doc.page.margins.bottom = prevBottom;
    }

    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      this.doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      this.doc.on("end", () => resolve(Buffer.concat(chunks)));
      this.doc.on("error", (err) => reject(err));
      this.doc.end();
    });
  }
}

export interface GeneratedPdfResult {
  buffer: Buffer;
  filename: string;
  itemCount: number;
  targetIds: string[];
  titleSummary: string;
}

/**
 * Template 1: Clean Compact Monochrome Application Pipeline Report (Portrait).
 */
export async function buildPipelineStatusPdf(params: {
  userName: string;
  planTier: PlanTier;
  items: Array<PipelineItemDoc & { _id: unknown }>;
  filtersSummary: string;
  includeNotes: boolean;
}): Promise<GeneratedPdfResult> {
  void params.planTier;
  const engine = new PdfLayoutEngine({
    landscape: false,
    title: "Application Pipeline Report",
  });

  const activeCount = params.items.filter(
    (i) => !["awarded", "archived"].includes(i.stage)
  ).length;
  const submittedCount = params.items.filter((i) =>
    ["submitted", "waitlisted"].includes(i.stage)
  ).length;
  const awardedTotal = params.items
    .filter((i) => i.stage === "awarded")
    .reduce(
      (sum, i) => sum + Number(i.actualAwardUsd ?? i.estimatedAwardUsd ?? 0),
      0
    );

  engine.drawHeader({
    title: "Application Pipeline Report",
    metaLine: `Member: ${params.userName}  |  Date: ${engine.generatedDateIso}  |  Filter: ${params.filtersSummary}`,
  });

  engine.drawSummaryBar(
    `Total Tracked: ${params.items.length}   |   Active: ${activeCount}   |   Submitted / Waitlisted: ${submittedCount}   |   Total Awarded: ${
      awardedTotal > 0 ? formatAmountDisplay(awardedTotal) : "$0"
    }`
  );

  // Upcoming Deadlines (compact 4-column table)
  const now = new Date();
  const upcoming = params.items
    .filter((i) => {
      const deadline = i.customDeadlineAt ?? i.agencyCloseDate;
      return (
        deadline &&
        !["awarded", "archived"].includes(i.stage) &&
        new Date(deadline) >= now
      );
    })
    .sort((a, b) => {
      const da = new Date((a.customDeadlineAt ?? a.agencyCloseDate)!).getTime();
      const db = new Date((b.customDeadlineAt ?? b.agencyCloseDate)!).getTime();
      return da - db;
    })
    .slice(0, 6);

  if (upcoming.length > 0) {
    engine.drawSectionHeading("Upcoming Deadlines");
    engine.drawTable(
      [
        { key: "program", header: "Program", width: 265 },
        { key: "stage", header: "Stage", width: 100 },
        { key: "deadline", header: "Deadline", width: 95 },
        { key: "days", header: "Remaining", width: 80, align: "right" },
      ],
      upcoming.map((item) => {
        const d = new Date((item.customDeadlineAt ?? item.agencyCloseDate)!);
        const daysLeft = Math.max(
          0,
          Math.ceil((d.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
        );
        return {
          cells: {
            program: item.title,
            stage: STAGE_LABEL_MAP[item.stage],
            deadline: formatUtcDate(d),
            days: `${daysLeft}d`,
          },
        };
      })
    );
  }

  engine.drawSectionHeading(`Tracked Programs (${params.items.length})`);

  if (params.items.length === 0) {
    engine.drawFlowingParagraphs([
      "No programs matched your current filter selection.",
    ]);
  } else {
    params.items.forEach((item, idx) => {
      const cat = getRegisteredCategoryByCode(item.primaryCategory);
      const catLabel = cat
        ? `${item.primaryCategory} ${cat.title}`
        : `Category ${item.primaryCategory}`;
      const doneDocs = (item.checklistItems ?? []).filter((c) => c.completed).length;
      const totalDocs = (item.checklistItems ?? []).length;
      const deadlineDate = item.customDeadlineAt ?? item.agencyCloseDate;

      const amountDisplay =
        item.stage === "awarded" && item.actualAwardUsd !== null
          ? `Awarded ${formatAmountDisplay(item.actualAwardUsd)}`
          : item.estimatedAwardUsd !== null
            ? `Est. ${formatAmountDisplay(item.estimatedAwardUsd)}`
            : "Amount varies";

      const metaParts = [
        `Category: ${catLabel}`,
        `Agency: ${item.department || "Not listed"}`,
        item.isLoanNotGrant ? "Repayable Loan" : "Grant / Aid",
        `Priority: ${PRIORITY_LABEL_MAP[item.priority] ?? item.priority}`,
        `Docs: ${doneDocs}/${totalDocs}`,
        `Deadline: ${formatUtcDate(deadlineDate)}`,
      ];
      if (item.remindMeAt) {
        metaParts.push(`Reminder: ${formatUtcDate(item.remindMeAt)}`);
      }

      engine.drawHorizontalPipelineRow({
        indexLabel: String(idx + 1),
        title: item.title,
        rightBadgeText: `${STAGE_LABEL_MAP[item.stage]}  |  ${amountDisplay}`,
        metaLine: metaParts.join("  |  "),
        portalUrl: item.officialUrl,
        portalRef: item.portalSubmissionRef || undefined,
        notes: params.includeNotes ? item.notes : undefined,
      });
    });
  }

  const buffer = await engine.finalizeToBuffer();
  return {
    buffer,
    filename: sanitizeDownloadFilename(
      `grabgrant-pipeline-${engine.generatedDateIso}.pdf`
    ),
    itemCount: params.items.length,
    targetIds: params.items.map((i) => String(i._id)),
    titleSummary: `Pipeline Report (${params.items.length} programs)`,
  };
}

export interface BriefExportTarget {
  id: string;
  sourceLabel: string;
  title: string;
  department: string;
  primaryCategory: string;
  officialApplicationUrl: string;
  officialSourceUrl: string;
  isLoanNotGrant: boolean;
  assistanceType: string;
  governmentLevel: string;
  geographyScope: string;
  states: string[];
  audienceTypes: string[];
  status: string;
  benefitDisplayText: string;
  openDate: Date | string | null;
  closeDate: Date | string | null;
  customDeadline: Date | string | null;
  renewalPeriod: string;
  summary: string;
  description: string;
  eligibilitySummary: string;
  incomeRequirements: string;
  eligibilityCriteria: string[];
  applicationProcedure: string[];
  checklistItems: Array<{ label: string; required: boolean; completed: boolean }>;
  notices: Array<{ severity: string; title: string; body: string }>;
  keyFacts: Array<{ label: string; value: string }>;
  structuredTables: Array<{
    title: string;
    columns: string[];
    rows: string[][];
  }>;
  pipelineStage?: PipelineStage | null;
  pipelinePriority?: string | null;
  portalSubmissionRef?: string;
  notes?: string;
  appealGuide?: ReturnType<typeof getAppealGuideForCategory> | null;
}

/**
 * Template 2: Clean Monochrome Single-Grant Readiness & Checklist Packet (Portrait).
 */
export async function buildOpportunityPacketPdf(params: {
  userName: string;
  planTier: PlanTier;
  target: BriefExportTarget;
}): Promise<GeneratedPdfResult> {
  void params.planTier;
  const { target } = params;
  const cat = getRegisteredCategoryByCode(target.primaryCategory);
  const engine = new PdfLayoutEngine({
    landscape: false,
    title: `${target.title} - Program Readiness Packet`,
  });

  engine.drawHeader({
    title: target.title,
    metaLine: `${target.department}  |  ${
      cat ? `${target.primaryCategory} ${cat.title}` : `Category ${target.primaryCategory}`
    }  |  Prepared for ${params.userName} (${engine.generatedDateIso})`,
  });

  if (target.isLoanNotGrant) {
    engine.drawNoteBox("Notice: Repayable Loan Program", [
      "Classified as a repayable loan rather than a non-repayable grant. Verify interest rate and repayment terms on the official portal before accepting.",
    ]);
  }

  engine.drawSectionHeading("Official Portal & Key Facts");
  engine.drawKeyValueGrid(
    [
      {
        label: "Official Application Portal",
        value: target.officialApplicationUrl || "See reference URL",
        link: target.officialApplicationUrl,
      },
      {
        label: "Official Source URL",
        value: target.officialSourceUrl || target.officialApplicationUrl || "Not listed",
        link: target.officialSourceUrl || target.officialApplicationUrl,
      },
      {
        label: "Benefit / Aid Type",
        value: `${target.benefitDisplayText} (${target.assistanceType})`,
      },
      {
        label: "Dates & Renewal",
        value: `Deadline: ${formatUtcDate(target.customDeadline ?? target.closeDate)} | Open: ${formatUtcDate(target.openDate)}${target.renewalPeriod ? ` | Cycle: ${target.renewalPeriod}` : ""}`,
      },
      {
        label: "Coverage & Audience",
        value: `${target.governmentLevel} (${target.geographyScope})${
          target.states.length > 0 ? ` [${target.states.slice(0, 6).join(", ")}${target.states.length > 6 ? ` +${target.states.length - 6}` : ""}]` : ""
        }`,
      },
      {
        label: target.pipelineStage ? "Stage & Confirmation Ref #" : "Confirmation Ref #",
        value: target.pipelineStage
          ? `${STAGE_LABEL_MAP[target.pipelineStage]} (${PRIORITY_LABEL_MAP[target.pipelinePriority ?? "medium"] ?? "Medium"}) | Ref: ${target.portalSubmissionRef || "____________"}`
          : "________________________ (Record agency tracking ID)",
      },
    ],
    2
  );

  if (target.summary || target.description) {
    engine.drawSectionHeading("Program Overview");
    const paras: string[] = [];
    if (target.summary) paras.push(target.summary);
    if (target.description && target.description !== target.summary) {
      paras.push(target.description);
    }
    engine.drawFlowingParagraphs(paras);
  }

  engine.drawSectionHeading("Eligibility Rules");
  const eligParas: string[] = [];
  if (target.eligibilitySummary) eligParas.push(target.eligibilitySummary);
  if (target.incomeRequirements) {
    eligParas.push(`Income Threshold: ${target.incomeRequirements}`);
  }
  if (eligParas.length > 0) {
    engine.drawFlowingParagraphs(eligParas);
  }
  if (target.eligibilityCriteria.length > 0) {
    engine.drawFlowingParagraphs(target.eligibilityCriteria, { bullet: true });
  } else if (eligParas.length === 0) {
    engine.drawFlowingParagraphs([
      "Verify full household or organization eligibility rules on the official portal.",
    ]);
  }

  for (const notice of target.notices) {
    engine.drawNoteBox(`Agency Notice: ${notice.title}`, [notice.body]);
  }

  if (target.pipelineStage === "archived" && target.appealGuide) {
    engine.drawNoteBox(`Appeal Guide: ${target.appealGuide.programArea}`, [
      `Reconsideration Window: ${target.appealGuide.typicalWindow}`,
      ...target.appealGuide.actionSteps.map((s, idx) => `${idx + 1}. ${s}`),
      `Free Assistance: ${target.appealGuide.freeAdvocateLabel}`,
    ]);
  }

  engine.drawSectionHeading("Document Readiness Checklist");
  engine.drawChecklist(target.checklistItems);

  if (target.applicationProcedure.length > 0) {
    engine.drawSectionHeading("Application Steps");
    engine.drawFlowingParagraphs(
      target.applicationProcedure.map((step, i) => `${i + 1}. ${step}`)
    );
  }

  if (target.keyFacts.length > 0) {
    engine.drawSectionHeading("Additional Program Facts");
    engine.drawKeyValueGrid(
      target.keyFacts.map((kf) => ({ label: kf.label, value: kf.value })),
      2
    );
  }

  for (const tbl of target.structuredTables.slice(0, 3)) {
    if (!tbl.columns?.length || !tbl.rows?.length) continue;
    engine.drawSectionHeading(tbl.title);
    const colCount = Math.min(tbl.columns.length, 5);
    const colW = engine.contentWidth / colCount;
    const cols: TableColumnSpec[] = tbl.columns.slice(0, colCount).map((c, idx) => ({
      key: `c${idx}`,
      header: c,
      width: colW,
    }));
    const rows: TableRowSpec[] = tbl.rows.slice(0, 20).map((r) => {
      const cells: Record<string, string> = {};
      cols.forEach((col, idx) => {
        cells[col.key] = r[idx] ?? "-";
      });
      return { cells };
    });
    engine.drawTable(cols, rows, { fontSize: 7.8 });
  }

  if (target.notes) {
    engine.drawSectionHeading("Saved Planning Notes");
    engine.drawFlowingParagraphs([target.notes]);
  }

  const buffer = await engine.finalizeToBuffer();
  return {
    buffer,
    filename: sanitizeDownloadFilename(
      `grabgrant-packet-${target.title.slice(0, 48)}-${engine.generatedDateIso}.pdf`
    ),
    itemCount: 1,
    targetIds: [target.id],
    titleSummary: target.title,
  };
}

export interface CompareProgramRow {
  id: string;
  title: string;
  department: string;
  categoryTitle: string;
  governmentLevel: string;
  statesSummary: string;
  status: string;
  aidTypeLabel: string;
  isLoanNotGrant: boolean;
  benefitRange: string;
  closeDateText: string;
  eligibilitySummary: string;
  docsSummary: string;
  pipelineStageText: string;
  officialUrl: string;
}

/**
 * Template 3: Clean Monochrome Side-by-Side Comparison Matrix (Landscape).
 */
export async function buildComparisonMatrixPdf(params: {
  userName: string;
  planTier: PlanTier;
  programs: CompareProgramRow[];
}): Promise<GeneratedPdfResult> {
  void params.planTier;
  const engine = new PdfLayoutEngine({
    landscape: true,
    title: "Side-by-Side Program Comparison",
  });

  engine.drawHeader({
    title: "Side-by-Side Program Comparison",
    metaLine: `Member: ${params.userName}  |  Programs: ${params.programs.length}  |  Date: ${engine.generatedDateIso}`,
  });

  const chunkSize = 4;
  for (let start = 0; start < params.programs.length; start += chunkSize) {
    const group = params.programs.slice(start, start + chunkSize);
    if (start > 0) {
      engine.addNewPage();
    }
    if (params.programs.length > chunkSize) {
      engine.drawSectionHeading(
        `Matrix (${start + 1} - ${start + group.length} of ${params.programs.length})`
      );
    }

    const attrColW = 122;
    const progColW = (engine.contentWidth - attrColW) / group.length;
    const columns: TableColumnSpec[] = [
      { key: "attribute", header: "Criteria", width: attrColW },
      ...group.map((p, idx) => ({
        key: `p${idx}`,
        header: p.title,
        width: progColW,
      })),
    ];

    const attributes: Array<{
      label: string;
      getter: (p: CompareProgramRow) => string;
    }> = [
      { label: "Agency", getter: (p) => p.department || "See portal" },
      { label: "Category", getter: (p) => p.categoryTitle },
      { label: "Level & Scope", getter: (p) => `${p.governmentLevel} | ${p.statesSummary}` },
      { label: "Aid Type", getter: (p) => p.aidTypeLabel },
      { label: "Benefit / Award", getter: (p) => p.benefitRange },
      { label: "Status & Deadline", getter: (p) => `${p.status} | ${p.closeDateText}` },
      { label: "Eligibility Rules", getter: (p) => p.eligibilitySummary },
      { label: "Required Docs", getter: (p) => p.docsSummary },
      { label: "Pipeline Stage", getter: (p) => p.pipelineStageText },
    ];

    const matrixRows: TableRowSpec[] = attributes.map((attr) => {
      const cells: Record<string, string> = { attribute: attr.label };
      group.forEach((prog, idx) => {
        cells[`p${idx}`] = attr.getter(prog);
      });
      return { cells };
    });

    engine.drawTable(columns, matrixRows, { fontSize: 7.9 });

    engine.drawSectionHeading("Official Portal Links", 32);
    engine.drawKeyValueGrid(
      group.map((prog) => ({
        label: prog.title,
        value: prog.officialUrl || "Official URL not listed",
        link: prog.officialUrl,
      })),
      Math.min(2, group.length)
    );
  }

  const buffer = await engine.finalizeToBuffer();
  return {
    buffer,
    filename: sanitizeDownloadFilename(
      `grabgrant-compare-${params.programs.length}-programs-${engine.generatedDateIso}.pdf`
    ),
    itemCount: params.programs.length,
    targetIds: params.programs.map((p) => p.id),
    titleSummary: `Comparison (${params.programs.length} programs)`,
  };
}

export function buildBriefTargetFromDocs(params: {
  pipelineItem?: (PipelineItemDoc & { _id: unknown }) | null;
  opportunity?: (OpportunityDoc & { _id: unknown }) | null;
}): BriefExportTarget {
  const { pipelineItem, opportunity } = params;
  const cat = pipelineItem?.primaryCategory ?? opportunity?.primaryCategory ?? "01";
  const stage = pipelineItem?.stage ?? null;

  const checklistItems =
    pipelineItem?.checklistItems && pipelineItem.checklistItems.length > 0
      ? pipelineItem.checklistItems.map((c) => ({
          label: c.label,
          required: Boolean(c.required),
          completed: Boolean(c.completed),
        }))
      : (opportunity?.requiredDocuments ?? []).map((docLabel) => ({
          label: docLabel,
          required: true,
          completed: false,
        }));

  const benefitDisplayText =
    opportunity?.benefitAmount?.displayText ||
    (pipelineItem?.estimatedAwardUsd !== null &&
    pipelineItem?.estimatedAwardUsd !== undefined
      ? `Est. ${formatAmountDisplay(pipelineItem.estimatedAwardUsd)}`
      : "Varies / Check agency schedule");

  return {
    id: String(pipelineItem?._id ?? opportunity?._id ?? ""),
    sourceLabel: pipelineItem ? "Saved Pipeline Grant" : "Verified Aid Catalog",
    title: pipelineItem?.title || opportunity?.title || "Government Aid Program",
    department:
      pipelineItem?.department || opportunity?.department || "Administering Agency",
    primaryCategory: cat,
    officialApplicationUrl:
      opportunity?.officialApplicationUrl ||
      pipelineItem?.officialUrl ||
      opportunity?.officialSourceUrl ||
      "",
    officialSourceUrl:
      opportunity?.officialSourceUrl || pipelineItem?.officialUrl || "",
    isLoanNotGrant: Boolean(
      pipelineItem?.isLoanNotGrant ?? opportunity?.isLoanNotGrant
    ),
    assistanceType: formatHumanEnum(opportunity?.assistanceType, "Assistance"),
    governmentLevel: formatHumanEnum(opportunity?.geography?.level, "Federal / State"),
    geographyScope: formatHumanEnum(
      opportunity?.geography?.scope,
      "Check eligibility rules"
    ),
    states: opportunity?.geography?.states ?? [],
    audienceTypes: (opportunity?.audienceTypes ?? []).map((a) =>
      formatHumanEnum(a, a)
    ),
    status: formatHumanEnum(
      opportunity?.status ||
        (pipelineItem ? STAGE_LABEL_MAP[pipelineItem.stage] : "Active"),
      "Active"
    ),
    benefitDisplayText,
    openDate: opportunity?.dates?.openDate ?? null,
    closeDate: opportunity?.dates?.closeDate ?? null,
    customDeadline:
      pipelineItem?.customDeadlineAt ?? pipelineItem?.agencyCloseDate ?? null,
    renewalPeriod: opportunity?.dates?.renewalPeriod ?? "",
    summary: opportunity?.summary ?? "",
    description: opportunity?.description ?? "",
    eligibilitySummary: opportunity?.eligibility?.summary ?? "",
    incomeRequirements: opportunity?.eligibility?.incomeRequirements ?? "",
    eligibilityCriteria: opportunity?.eligibility?.criteria ?? [],
    applicationProcedure: opportunity?.applicationProcedure ?? [],
    checklistItems,
    notices: (opportunity?.notices ?? []).map((n) => ({
      severity: n.severity,
      title: n.title,
      body: n.body,
    })),
    keyFacts: (opportunity?.keyFacts ?? []).map((k) => ({
      label: k.label,
      value: k.value,
    })),
    structuredTables: (opportunity?.structuredTables ?? []).map((t) => ({
      title: t.title,
      columns: Array.from(t.columns ?? []).map((c) => String(c ?? "")),
      rows: Array.from(t.rows ?? []).map((r) => {
        const raw = r as unknown;
        return Array.isArray(raw)
          ? raw.map((cell) => String(cell ?? ""))
          : [];
      }),
    })),
    pipelineStage: stage,
    pipelinePriority: pipelineItem?.priority ?? null,
    portalSubmissionRef: pipelineItem?.portalSubmissionRef ?? "",
    notes: pipelineItem?.notes ?? "",
    appealGuide: stage === "archived" ? getAppealGuideForCategory(cat) : null,
  };
}

/**
 * Template 4: Document Readiness Checklist Report (Portrait).
 * Lists ready (checked), missing, and expiring/refresh items plus custom fields and notes.
 */
export async function buildReadinessChecklistPdf(params: {
  userName: string;
  planTier: PlanTier;
  accessLevel: "household" | "household_and_track_b";
  items: DocumentReadinessDTO[];
}): Promise<GeneratedPdfResult> {
  void params.planTier;
  const engine = new PdfLayoutEngine({
    landscape: false,
    title: "Document Readiness Checklist",
  });

  const readyItems = params.items.filter((it) => it.status === "ready");
  const missingOrRefresh = params.items.filter((it) => it.status !== "ready");
  const completionPct =
    params.items.length > 0
      ? Math.round((readyItems.length / params.items.length) * 100)
      : 0;

  engine.drawHeader({
    title: "Document Readiness Checklist",
    metaLine: `Member: ${params.userName}  |  Date: ${engine.generatedDateIso}  |  Scope: ${
      params.accessLevel === "household_and_track_b"
        ? "Household + Organization"
        : "Household"
    }`,
  });

  engine.drawSummaryBar(
    `Total Documents: ${params.items.length}   |   Ready (Ticked): ${readyItems.length}   |   Missing / Needs Attention: ${missingOrRefresh.length}   |   Readiness: ${completionPct}%`
  );

  engine.drawSectionHeading(`Ready Documents (${readyItems.length})`);
  if (readyItems.length > 0) {
    engine.drawChecklist(
      readyItems.map((it) => ({
        label: `${it.label}${it.requiredFor ? ` — For: ${it.requiredFor}` : ""}`,
        required: false,
        completed: true,
      }))
    );
  } else {
    engine.drawFlowingParagraphs([
      "No documents are marked as ready yet. Tick completed documents in your readiness tracker.",
    ]);
  }

  engine.drawSectionHeading(`Missing or Needs Refresh (${missingOrRefresh.length})`);
  if (missingOrRefresh.length > 0) {
    engine.drawChecklist(
      missingOrRefresh.map((it) => {
        const tag =
          it.status === "expiring"
            ? "[Expiring Soon] "
            : it.status === "expired"
              ? "[Needs Refresh] "
              : "";
        return {
          label: `${tag}${it.label}${it.requiredFor ? ` — For: ${it.requiredFor}` : ""}`,
          required: true,
          completed: false,
        };
      })
    );
  } else {
    engine.drawFlowingParagraphs([
      "All tracked documents are currently marked as ready.",
    ]);
  }

  if (params.items.length > 0) {
    engine.drawSectionHeading("Detailed Document Tracker");
    engine.drawTable(
      [
        { key: "document", header: "Document & Custom Details", width: 255 },
        { key: "track", header: "Track", width: 75 },
        { key: "status", header: "Status", width: 85 },
        { key: "expiry", header: "Fresh Until", width: 125 },
      ],
      params.items.map((it) => {
        const statusText =
          it.status === "ready"
            ? "Ready"
            : it.status === "expiring"
              ? "Expiring Soon"
              : it.status === "expired"
                ? "Needs Refresh"
                : "Missing";
        const detailLines = [it.label];
        if (it.categoryTag) detailLines.push(`Category: ${it.categoryTag}`);
        if (it.requiredFor) detailLines.push(`Required for: ${it.requiredFor}`);
        if (it.customFields.length > 0) {
          detailLines.push(
            it.customFields.map((f) => `${f.label}: ${f.value || "-"}`).join(" | ")
          );
        }
        if (it.notes) detailLines.push(`Note: ${it.notes}`);

        return {
          cells: {
            document: detailLines.join("\n"),
            track: it.track === "track_b_org" ? "Organization" : "Household",
            status: statusText,
            expiry: it.freshUntilDate ? formatUtcDate(it.freshUntilDate) : "No expiry set",
          },
        };
      }),
      { fontSize: 8 }
    );
  }

  const buffer = await engine.finalizeToBuffer();
  return {
    buffer,
    filename: sanitizeDownloadFilename(
      `grabgrant-document-readiness-${engine.generatedDateIso}.pdf`
    ),
    itemCount: params.items.length,
    targetIds: params.items.map((it) => it.id),
    titleSummary: `Document Readiness (${readyItems.length}/${params.items.length} Ready)`,
  };
}
