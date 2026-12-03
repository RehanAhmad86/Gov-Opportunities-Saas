import PDFDocument from "pdfkit";
import { getRegisteredCategoryByCode } from "@/config/categories/category-registry";
import { getAppealGuideForCategory } from "@/config/compliance/appeal-windows";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import type { PipelineItemDoc, PipelineStage } from "@/models/PipelineItem";
import type { OpportunityDoc } from "@/models/Opportunity";
import type { PlanTier } from "@/models/User";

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

const PALETTE = {
  ink: "#1F140E",
  muted: "#594436",
  faint: "#7A6557",
  accent: "#8A572A",
  accentSoft: "#FAF6F0",
  tableHeaderBg: "#EFE6D8",
  border: "#D8CFC4",
  borderLight: "#E8E0D5",
  warnBg: "#FFFBEB",
  warnAccent: "#B45309",
  warnText: "#78350F",
  successBg: "#F0FDF4",
  successAccent: "#15803D",
  successText: "#14532D",
  white: "#FFFFFF",
};

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

/**
 * Normalizes strings for PDFKit's built-in WinAnsi Helvetica fonts so there
 * are zero missing-glyph boxes, broken Unicode arrows, or control-char glitches.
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
    // Keep standard printable ASCII + newlines only so WinAnsi never renders junk
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/[ \f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Ensures long unbroken strings (such as deep .gov URLs with no spaces) wrap cleanly
 * inside narrow table cells instead of overflowing column boundaries.
 */
function wrapBreakableText(raw: string, maxTokenLen = 34): string {
  const clean = sanitizePdfText(raw);
  if (!clean) return "";

  return clean
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part) || part.length <= maxTokenLen) {
        return part;
      }
      // Insert gentle break spaces after URL slashes/query separators or fixed chunks
      const withPunctBreaks = part.replace(/([/?&=_-])(?=\S)/g, "$1 ");
      const subParts = withPunctBreaks.split(" ");
      return subParts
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
  if (!value) return "Not specified";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Not specified";
  return d.toISOString().slice(0, 10);
}

function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "Varies / Not specified";
  }
  return `$${Math.round(Number(value)).toLocaleString("en-US")}`;
}

function formatPlanLabel(tier: PlanTier): string {
  switch (tier) {
    case "free":
      return "Free";
    case "basic":
      return "Basic";
    case "professional":
      return "Professional";
    case "premium":
      return "Premium";
  }
}

export function sanitizeDownloadFilename(raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const trimmed = base.slice(0, 96) || "findgovaid-export";
  return trimmed.endsWith(".pdf") ? trimmed : `${trimmed}.pdf`;
}

function splitLongParagraphs(text: string, maxChunkChars = 650): string[] {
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
    // Break long wall-of-text paragraphs along sentence boundaries cleanly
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

interface TableRowSubLine {
  label: string;
  text: string;
  link?: string | null;
}

interface TableRowSpec {
  cells: Record<string, string>;
  subLines?: TableRowSubLine[];
  highlightTone?: "warn" | "success" | null;
}

/**
 * Deterministic PDFKit layout coordinator. Every section, grid, row, checklist item,
 * and paragraph is measured BEFORE drawing so page breaks are crisp and nothing overlaps.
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
      ? { top: 44, bottom: 54, left: 42, right: 42 }
      : { top: 48, bottom: 56, left: 44, right: 44 };

    this.doc = new PDFDocument({
      size: "LETTER",
      layout: landscape ? "landscape" : "portrait",
      margins,
      bufferPages: true,
      info: {
        Title: sanitizePdfText(options.title),
        Author: "FindGovAid",
        Creator: "FindGovAid Workspace Export",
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
    const fontSize = opts.fontSize ?? 9.5;
    const lineGap = opts.lineGap ?? 2;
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

  drawDocumentHeader(params: {
    kicker: string;
    title: string;
    subtitle: string;
    meta: Array<{ label: string; value: string }>;
  }): void {
    const doc = this.doc;
    doc.x = this.left;
    doc.y = this.top;

    doc
      .font(FONT_BOLD)
      .fontSize(8.5)
      .fillColor(PALETTE.accent)
      .text(sanitizePdfText(params.kicker).toUpperCase(), this.left, doc.y, {
        width: this.contentWidth,
      });

    doc.y += 3;
    doc
      .font(FONT_BOLD)
      .fontSize(17)
      .fillColor(PALETTE.ink)
      .text(sanitizePdfText(params.title), this.left, doc.y, {
        width: this.contentWidth,
        lineGap: 2,
      });

    if (params.subtitle) {
      doc.y += 3;
      doc
        .font(FONT_REGULAR)
        .fontSize(9.5)
        .fillColor(PALETTE.muted)
        .text(sanitizePdfText(params.subtitle), this.left, doc.y, {
          width: this.contentWidth,
          lineGap: 2,
        });
    }

    doc.y += 8;

    // Metadata strip (2 or 4 cells across cleanly)
    if (params.meta.length > 0) {
      this.drawKeyValueGrid(params.meta, Math.min(4, params.meta.length));
    }

    // Warm crisp divider rule
    doc.y += 4;
    doc
      .moveTo(this.left, doc.y)
      .lineTo(this.right, doc.y)
      .lineWidth(1.5)
      .strokeColor(PALETTE.accent)
      .stroke();
    doc.y += 12;
  }

  drawSectionHeading(title: string, minFollowingSpace = 44): void {
    this.ensureSpace(26 + minFollowingSpace);
    const startY = this.doc.y;
    const text = sanitizePdfText(title);
    this.doc
      .font(FONT_BOLD)
      .fontSize(11)
      .fillColor(PALETTE.ink)
      .text(text, this.left, startY, { width: this.contentWidth });

    const ruleY = this.doc.y + 3;
    this.doc
      .moveTo(this.left, ruleY)
      .lineTo(this.right, ruleY)
      .lineWidth(0.75)
      .strokeColor(PALETTE.border)
      .stroke();
    this.doc.y = ruleY + 8;
  }

  drawKpiRow(
    cards: Array<{ label: string; value: string; hint?: string }>
  ): void {
    if (cards.length === 0) return;
    const gap = 8;
    const cardW =
      (this.contentWidth - gap * (cards.length - 1)) / cards.length;
    const padX = 10;
    const padY = 8;
    const innerW = cardW - padX * 2;

    let maxH = 0;
    for (const c of cards) {
      const hLabel = this.measure(c.label, {
        width: innerW,
        font: FONT_BOLD,
        fontSize: 7.5,
      });
      const hVal = this.measure(c.value, {
        width: innerW,
        font: FONT_BOLD,
        fontSize: 13.5,
      });
      const hHint = c.hint
        ? this.measure(c.hint, {
            width: innerW,
            font: FONT_REGULAR,
            fontSize: 7.5,
          }) + 2
        : 0;
      const total = padY * 2 + hLabel + 4 + hVal + hHint;
      if (total > maxH) maxH = total;
    }

    this.ensureSpace(maxH + 8);
    const startY = this.doc.y;

    cards.forEach((c, idx) => {
      const x = this.left + idx * (cardW + gap);
      this.doc
        .save()
        .roundedRect(x, startY, cardW, maxH, 4)
        .fillAndStroke(PALETTE.accentSoft, PALETTE.border)
        .restore();

      let cy = startY + padY;
      this.doc
        .font(FONT_BOLD)
        .fontSize(7.5)
        .fillColor(PALETTE.muted)
        .text(sanitizePdfText(c.label), x + padX, cy, { width: innerW });
      cy = this.doc.y + 3;

      this.doc
        .font(FONT_BOLD)
        .fontSize(13.5)
        .fillColor(PALETTE.ink)
        .text(sanitizePdfText(c.value), x + padX, cy, { width: innerW });

      if (c.hint) {
        cy = this.doc.y + 2;
        this.doc
          .font(FONT_REGULAR)
          .fontSize(7.5)
          .fillColor(PALETTE.faint)
          .text(sanitizePdfText(c.hint), x + padX, cy, { width: innerW });
      }
    });

    this.doc.x = this.left;
    this.doc.y = startY + maxH + 12;
  }

  drawKeyValueGrid(
    pairs: Array<{ label: string; value: string; link?: string | null }>,
    cols = 2
  ): void {
    if (pairs.length === 0) return;
    const colCount = Math.max(1, cols);
    const gap = 8;
    const colW = (this.contentWidth - gap * (colCount - 1)) / colCount;
    const padX = 8;
    const padY = 6;
    const innerW = colW - padX * 2;

    for (let i = 0; i < pairs.length; i += colCount) {
      const rowPairs = pairs.slice(i, i + colCount);
      let rowH = 0;

      const prepared = rowPairs.map((p) => {
        const labelText = sanitizePdfText(p.label).toUpperCase();
        const valueText = wrapBreakableText(
          p.value || "Not specified",
          Math.max(22, Math.floor(innerW / 5.2))
        );
        const hLabel = this.measure(labelText, {
          width: innerW,
          font: FONT_BOLD,
          fontSize: 7,
          lineGap: 1,
        });
        const hVal = this.measure(valueText, {
          width: innerW,
          font: FONT_REGULAR,
          fontSize: 8.8,
          lineGap: 1.5,
        });
        const cellH = padY * 2 + hLabel + 3 + hVal;
        if (cellH > rowH) rowH = cellH;
        return { labelText, valueText, link: p.link };
      });

      this.ensureSpace(rowH + 4);
      const startY = this.doc.y;

      prepared.forEach((cell, idx) => {
        const x = this.left + idx * (colW + gap);
        this.doc
          .save()
          .roundedRect(x, startY, colW, rowH, 3)
          .fillAndStroke(PALETTE.white, PALETTE.borderLight)
          .restore();

        this.doc
          .font(FONT_BOLD)
          .fontSize(7)
          .fillColor(PALETTE.faint)
          .text(cell.labelText, x + padX, startY + padY, {
            width: innerW,
            lineGap: 1,
          });

        const valY = this.doc.y + 2;
        const safeLink = isSafeHttpUrl(cell.link) ? cell.link : null;
        this.doc
          .font(FONT_REGULAR)
          .fontSize(8.8)
          .fillColor(safeLink ? PALETTE.accent : PALETTE.ink)
          .text(cell.valueText, x + padX, valY, {
            width: innerW,
            lineGap: 1.5,
            link: safeLink ?? undefined,
            underline: Boolean(safeLink),
          });
      });

      this.doc.x = this.left;
      this.doc.y = startY + rowH + 6;
    }
  }

  drawCallout(params: {
    title: string;
    lines: string[];
    tone: "info" | "warn" | "success";
  }): void {
    const cleanLines = params.lines
      .map((l) => sanitizePdfText(l))
      .filter(Boolean);
    if (cleanLines.length === 0) return;

    const bg =
      params.tone === "warn"
        ? PALETTE.warnBg
        : params.tone === "success"
          ? PALETTE.successBg
          : PALETTE.accentSoft;
    const stripe =
      params.tone === "warn"
        ? PALETTE.warnAccent
        : params.tone === "success"
          ? PALETTE.successAccent
          : PALETTE.accent;
    const titleColor =
      params.tone === "warn"
        ? PALETTE.warnText
        : params.tone === "success"
          ? PALETTE.successText
          : PALETTE.ink;

    const padLeft = 14;
    const padRight = 10;
    const padY = 9;
    const innerW = this.contentWidth - padLeft - padRight;

    const titleText = sanitizePdfText(params.title);
    const titleH = this.measure(titleText, {
      width: innerW,
      font: FONT_BOLD,
      fontSize: 9.5,
      lineGap: 1.5,
    });

    const lineHeights = cleanLines.map((l) =>
      this.measure(l, {
        width: innerW,
        font: FONT_REGULAR,
        fontSize: 8.8,
        lineGap: 2,
      })
    );
    const totalBodyH =
      lineHeights.reduce((acc, h) => acc + h, 0) +
      Math.max(0, cleanLines.length - 1) * 4;
    const boxH = padY * 2 + titleH + 4 + totalBodyH;

    // If a callout fits cleanly on one page, keep it atomic; otherwise render chunks
    if (boxH <= this.bottomLimit - this.top - 10) {
      this.ensureSpace(boxH + 6);
      const startY = this.doc.y;
      this.doc
        .save()
        .roundedRect(this.left, startY, this.contentWidth, boxH, 4)
        .fillAndStroke(bg, PALETTE.borderLight)
        .rect(this.left, startY, 3.5, boxH)
        .fill(stripe)
        .restore();

      this.doc
        .font(FONT_BOLD)
        .fontSize(9.5)
        .fillColor(titleColor)
        .text(titleText, this.left + padLeft, startY + padY, {
          width: innerW,
          lineGap: 1.5,
        });

      let cy = this.doc.y + 4;
      for (let i = 0; i < cleanLines.length; i++) {
        this.doc
          .font(FONT_REGULAR)
          .fontSize(8.8)
          .fillColor(PALETTE.ink)
          .text(cleanLines[i], this.left + padLeft, cy, {
            width: innerW,
            lineGap: 2,
          });
        cy = this.doc.y + 4;
      }

      this.doc.x = this.left;
      this.doc.y = startY + boxH + 10;
    } else {
      this.drawFlowingParagraphs([titleText, ...cleanLines]);
    }
  }

  drawFlowingParagraphs(
    paragraphs: string[],
    opts?: { fontSize?: number; color?: string; bullet?: boolean }
  ): void {
    const fontSize = opts?.fontSize ?? 9.2;
    const color = opts?.color ?? PALETTE.ink;
    const isBullet = Boolean(opts?.bullet);
    const indent = isBullet ? 12 : 0;
    const textWidth = this.contentWidth - indent;

    for (const raw of paragraphs) {
      const chunks = splitLongParagraphs(raw, 550);
      for (const chunk of chunks) {
        const display = isBullet ? `-  ${chunk}` : chunk;
        const h = this.measure(display, {
          width: textWidth,
          font: FONT_REGULAR,
          fontSize,
          lineGap: 2.5,
        });
        this.ensureSpace(h + 4);
        const startY = this.doc.y;
        this.doc
          .font(FONT_REGULAR)
          .fontSize(fontSize)
          .fillColor(color)
          .text(display, this.left + indent, startY, {
            width: textWidth,
            lineGap: 2.5,
          });
        this.doc.x = this.left;
        this.doc.y = this.doc.y + 5;
      }
    }
  }

  drawChecklist(
    items: Array<{ label: string; required?: boolean; completed?: boolean }>
  ): void {
    if (items.length === 0) {
      this.drawFlowingParagraphs([
        "No pre-built document items recorded yet. Confirm required proofs directly on the agency portal.",
      ]);
      return;
    }

    const boxSize = 9.5;
    const padY = 5;
    const labelX = this.left + 20;
    const labelW = this.contentWidth - 24;

    for (const item of items) {
      const suffix = item.required ? " (Required)" : " (Optional / If Applicable)";
      const labelText = sanitizePdfText(item.label) + suffix;
      const h = this.measure(labelText, {
        width: labelW,
        font: FONT_REGULAR,
        fontSize: 9,
        lineGap: 2,
      });
      const rowH = Math.max(16, h + padY * 2);

      this.ensureSpace(rowH + 2);
      const startY = this.doc.y;

      // Subtle bottom hairline separator
      this.doc
        .moveTo(this.left, startY + rowH)
        .lineTo(this.right, startY + rowH)
        .lineWidth(0.4)
        .strokeColor(PALETTE.borderLight)
        .stroke();

      // Vector checkbox (never depends on font glyphs!)
      const boxY = startY + padY + 1;
      this.doc.save();
      if (item.completed) {
        this.doc
          .roundedRect(this.left + 3, boxY, boxSize, boxSize, 1.5)
          .fillAndStroke(PALETTE.successAccent, PALETTE.successAccent);
        this.doc
          .moveTo(this.left + 5, boxY + 4.8)
          .lineTo(this.left + 7.2, boxY + 7.2)
          .lineTo(this.left + 10.6, boxY + 2.6)
          .lineWidth(1.3)
          .strokeColor(PALETTE.white)
          .stroke();
      } else {
        this.doc
          .roundedRect(this.left + 3, boxY, boxSize, boxSize, 1.5)
          .lineWidth(0.9)
          .strokeColor(PALETTE.muted)
          .stroke();
      }
      this.doc.restore();

      this.doc
        .font(FONT_REGULAR)
        .fontSize(9)
        .fillColor(item.completed ? PALETTE.faint : PALETTE.ink)
        .text(labelText, labelX, startY + padY, {
          width: labelW,
          lineGap: 2,
        });

      this.doc.x = this.left;
      this.doc.y = startY + rowH + 2;
    }

    this.doc.y += 6;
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

    const fontSize = opts?.fontSize ?? 8.3;
    const padX = 6;
    const padY = 6;

    const drawHeaderRow = (): number => {
      let headerH = 22;
      for (const col of cols) {
        const h = this.measure(col.header, {
          width: col.width - padX * 2,
          font: FONT_BOLD,
          fontSize: 8,
          lineGap: 1.5,
        });
        if (h + padY * 2 > headerH) headerH = h + padY * 2;
      }

      this.ensureSpace(headerH + 24);
      const y0 = this.doc.y;
      this.doc
        .save()
        .rect(this.left, y0, this.contentWidth, headerH)
        .fillAndStroke(PALETTE.tableHeaderBg, PALETTE.border)
        .restore();

      let x = this.left;
      for (const col of cols) {
        this.doc
          .font(FONT_BOLD)
          .fontSize(8)
          .fillColor(PALETTE.ink)
          .text(sanitizePdfText(col.header), x + padX, y0 + padY, {
            width: col.width - padX * 2,
            align: col.align ?? "left",
            lineGap: 1.5,
          });
        x += col.width;
      }

      this.doc.x = this.left;
      this.doc.y = y0 + headerH;
      return headerH;
    };

    drawHeaderRow();

    rows.forEach((row, idx) => {
      // Prepare each cell with safe token wrapping strictly calibrated to its column width
      const cellTexts: Record<string, string> = {};
      let cellsMaxH = 0;

      for (const col of cols) {
        const innerW = Math.max(24, col.width - padX * 2);
        const maxCharsPerLine = Math.max(14, Math.floor(innerW / 4.8));
        const wrapped = wrapBreakableText(row.cells[col.key] ?? "-", maxCharsPerLine);
        cellTexts[col.key] = wrapped || "-";

        const h = this.measure(cellTexts[col.key], {
          width: innerW,
          font: FONT_REGULAR,
          fontSize,
          lineGap: 1.8,
        });
        if (h > cellsMaxH) cellsMaxH = h;
      }

      // Optional full-width sub-lines (clickable URL / notes) below columns in the same row box
      const subWidth = this.contentWidth - padX * 2;
      const preparedSubs = (row.subLines ?? [])
        .map((s) => {
          const text = wrapBreakableText(
            `${sanitizePdfText(s.label)}: ${sanitizePdfText(s.text)}`,
            Math.max(40, Math.floor(subWidth / 4.6))
          );
          const h = this.measure(text, {
            width: subWidth,
            font: FONT_REGULAR,
            fontSize: 7.7,
            lineGap: 1.5,
          });
          return { text, link: s.link, h };
        })
        .filter((s) => s.h > 0);

      const subsTotalH =
        preparedSubs.length > 0
          ? 4 +
            preparedSubs.reduce((sum, s) => sum + s.h, 0) +
            Math.max(0, preparedSubs.length - 1) * 3
          : 0;

      const totalRowH = padY * 2 + cellsMaxH + subsTotalH;

      // Keep each row completely intact on a single page (unless taller than a full page)
      if (totalRowH <= this.bottomLimit - this.top - 26) {
        this.ensureSpace(totalRowH, () => {
          drawHeaderRow();
        });
      }

      const startY = this.doc.y;
      const bg =
        row.highlightTone === "warn"
          ? PALETTE.warnBg
          : row.highlightTone === "success"
            ? PALETTE.successBg
            : idx % 2 === 1
              ? PALETTE.accentSoft
              : PALETTE.white;

      this.doc
        .save()
        .rect(this.left, startY, this.contentWidth, totalRowH)
        .fillAndStroke(bg, PALETTE.borderLight)
        .restore();

      // Subtle vertical column dividers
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

      // Draw columns
      let x = this.left;
      for (const col of cols) {
        this.doc
          .font(FONT_REGULAR)
          .fontSize(fontSize)
          .fillColor(PALETTE.ink)
          .text(cellTexts[col.key], x + padX, startY + padY, {
            width: Math.max(24, col.width - padX * 2),
            align: col.align ?? "left",
            lineGap: 1.8,
          });
        x += col.width;
      }

      // Draw full-width sub-lines safely underneath columns
      if (preparedSubs.length > 0) {
        let subY = startY + padY + cellsMaxH + 4;
        for (const sub of preparedSubs) {
          const safeLink = isSafeHttpUrl(sub.link) ? sub.link : null;
          this.doc
            .font(FONT_REGULAR)
            .fontSize(7.7)
            .fillColor(safeLink ? PALETTE.accent : PALETTE.muted)
            .text(sub.text, this.left + padX, subY, {
              width: subWidth,
              lineGap: 1.5,
              link: safeLink ?? undefined,
              underline: Boolean(safeLink),
            });
          subY += sub.h + 3;
        }
      }

      this.doc.x = this.left;
      this.doc.y = startY + totalRowH;
    });

    this.doc.y += 10;
  }

  async finalizeToBuffer(): Promise<Buffer> {
    const disclaimer = `Generated by FindGovAid on ${this.generatedDateIso} for personal planning. Verify final deadlines and submit directly on the official .gov portal.`;

    const range = this.doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      this.doc.switchToPage(i);
      const prevBottom = this.doc.page.margins.bottom;
      this.doc.page.margins.bottom = 0;

      const lineY = this.doc.page.height - 38;
      const textY = this.doc.page.height - 30;

      this.doc
        .moveTo(this.left, lineY)
        .lineTo(this.right, lineY)
        .lineWidth(0.5)
        .strokeColor(PALETTE.border)
        .stroke();

      this.doc
        .font(FONT_ITALIC)
        .fontSize(7.3)
        .fillColor(PALETTE.faint)
        .text(disclaimer, this.left, textY, {
          width: this.contentWidth - 78,
          lineBreak: false,
        });

      this.doc
        .font(FONT_REGULAR)
        .fontSize(7.5)
        .fillColor(PALETTE.faint)
        .text(`Page ${i + 1} of ${range.count}`, this.right - 72, textY, {
          width: 72,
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
 * Template 1: Application Pipeline Status Report (Portrait).
 */
export async function buildPipelineStatusPdf(params: {
  userName: string;
  planTier: PlanTier;
  items: Array<PipelineItemDoc & { _id: unknown }>;
  filtersSummary: string;
  includeNotes: boolean;
}): Promise<GeneratedPdfResult> {
  const engine = new PdfLayoutEngine({
    landscape: false,
    title: "FindGovAid Application Pipeline Report",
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

  engine.drawDocumentHeader({
    kicker: "FindGovAid Member Workspace Export",
    title: "Application Pipeline Status Report",
    subtitle:
      "Structured personal planning report summarizing tracked programs, checklists, deadlines, and official portal links.",
    meta: [
      { label: "Prepared For", value: params.userName },
      { label: "Membership Plan", value: formatPlanLabel(params.planTier) },
      { label: "Export Date (UTC)", value: engine.generatedDateIso },
      { label: "Filters Applied", value: params.filtersSummary },
    ],
  });

  engine.drawKpiRow([
    {
      label: "Tracked Programs",
      value: String(params.items.length),
      hint: "In this filtered report",
    },
    {
      label: "Active In-Progress",
      value: String(activeCount),
      hint: "Shortlist through drafting",
    },
    {
      label: "Submitted / Waitlist",
      value: String(submittedCount),
      hint: "Awaiting agency review",
    },
    {
      label: "Awarded Total Recorded",
      value: `$${Math.round(awardedTotal).toLocaleString("en-US")}`,
      hint: "From saved award entries",
    },
  ]);

  // Nearest Deadlines Section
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
    .slice(0, 5);

  if (upcoming.length > 0) {
    engine.drawSectionHeading("Upcoming Deadlines (Next 5)");
    engine.drawTable(
      [
        { key: "program", header: "Program", width: 230 },
        { key: "stage", header: "Stage", width: 100 },
        { key: "deadline", header: "Deadline (UTC)", width: 98 },
        { key: "days", header: "Days Left", width: 96, align: "right" },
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
            days: `${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
          },
          highlightTone: daysLeft <= 7 ? "warn" : null,
        };
      })
    );
  }

  engine.drawSectionHeading("Program Pipeline Breakdown");

  const tableRows: TableRowSpec[] = params.items.map((item) => {
    const cat = getRegisteredCategoryByCode(item.primaryCategory);
    const doneDocs = (item.checklistItems ?? []).filter((c) => c.completed).length;
    const totalDocs = (item.checklistItems ?? []).length;
    const deadlineDate = item.customDeadlineAt ?? item.agencyCloseDate;
    const awardDisplay =
      item.stage === "awarded" && item.actualAwardUsd !== null
        ? `Awarded: ${formatCurrency(item.actualAwardUsd)}`
        : item.estimatedAwardUsd !== null
          ? `Est: ${formatCurrency(item.estimatedAwardUsd)}`
          : "Amount varies";

    const subLines: TableRowSubLine[] = [];
    if (isSafeHttpUrl(item.officialUrl)) {
      subLines.push({
        label: "Official Portal",
        text: item.officialUrl,
        link: item.officialUrl,
      });
    }
    if (item.portalSubmissionRef) {
      subLines.push({
        label: "Tracking Ref",
        text: item.portalSubmissionRef,
      });
    }
    if (params.includeNotes && item.notes) {
      subLines.push({
        label: "Notes",
        text: item.notes,
      });
    }

    return {
      cells: {
        program: `${item.title}\nAgency: ${item.department || "See official portal"}`,
        categoryType: `${cat ? cat.title : `Category ${item.primaryCategory}`}\n${
          item.isLoanNotGrant ? "REPAYABLE LOAN" : "Grant / Non-Repayable Aid"
        }`,
        stagePriority: `${STAGE_LABEL_MAP[item.stage]}\nPriority: ${
          PRIORITY_LABEL_MAP[item.priority] ?? item.priority
        }`,
        docsDeadline: `Docs: ${doneDocs}/${totalDocs} ready\nDue: ${formatUtcDate(
          deadlineDate
        )}`,
        value: awardDisplay,
      },
      subLines,
      highlightTone:
        item.stage === "awarded"
          ? "success"
          : item.isLoanNotGrant
            ? "warn"
            : null,
    };
  });

  engine.drawTable(
    [
      { key: "program", header: "Program & Agency", width: 162 },
      { key: "categoryType", header: "Category & Type", width: 108 },
      { key: "stagePriority", header: "Stage & Priority", width: 88 },
      { key: "docsDeadline", header: "Docs & Deadline", width: 92 },
      { key: "value", header: "Est. / Awarded", width: 74, align: "right" },
    ],
    tableRows,
    {
      emptyMessage:
        "No pipeline items matched your filter selection. Save opportunities from Aid & Grant Matcher or add a custom grant in /dashboard/pipeline.",
    }
  );

  engine.drawCallout({
    title: "Privacy & Submission Reminder",
    tone: "info",
    lines: [
      "FindGovAid never stores SSNs, tax return PDFs, bank routing numbers, or agency portal passwords. Verify eligibility rules on each official .gov portal before submitting.",
    ],
  });

  const buffer = await engine.finalizeToBuffer();
  return {
    buffer,
    filename: sanitizeDownloadFilename(
      `findgovaid-pipeline-report-${engine.generatedDateIso}.pdf`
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
 * Template 2: Single-Grant Readiness & Checklist Packet (Portrait).
 */
export async function buildOpportunityPacketPdf(params: {
  userName: string;
  planTier: PlanTier;
  target: BriefExportTarget;
}): Promise<GeneratedPdfResult> {
  const { target } = params;
  const cat = getRegisteredCategoryByCode(target.primaryCategory);
  const engine = new PdfLayoutEngine({
    landscape: false,
    title: `${target.title} - Readiness & Checklist Packet`,
  });

  engine.drawDocumentHeader({
    kicker: `Readiness & Checklist Packet | ${target.sourceLabel}`,
    title: target.title,
    subtitle: `${target.department || "Official Administering Agency"} | ${
      cat ? cat.title : `Category ${target.primaryCategory}`
    }`,
    meta: [
      { label: "Prepared For", value: params.userName },
      { label: "Membership Plan", value: formatPlanLabel(params.planTier) },
      { label: "Status / Scope", value: `${target.status.toUpperCase()} (${target.governmentLevel})` },
      { label: "Generated (UTC)", value: engine.generatedDateIso },
    ],
  });

  if (target.isLoanNotGrant) {
    engine.drawCallout({
      title: "Important Classification Notice: Repayable Loan Program",
      tone: "warn",
      lines: [
        "This program is classified as a repayable loan or credit obligation rather than a non-repayable grant. Confirm interest rates, deferment rules, and repayment terms on the official portal before accepting funds.",
      ],
    });
  }

  engine.drawSectionHeading("Official Portal Links & Key Facts");
  engine.drawKeyValueGrid(
    [
      {
        label: "Primary Application Portal",
        value: target.officialApplicationUrl || "See official source URL",
        link: target.officialApplicationUrl,
      },
      {
        label: "Official Reference URL",
        value: target.officialSourceUrl || target.officialApplicationUrl || "Not specified",
        link: target.officialSourceUrl || target.officialApplicationUrl,
      },
      {
        label: "Benefit Range / Format",
        value: `${target.benefitDisplayText || "Varies by household / award"} (${target.assistanceType})`,
      },
      {
        label: "Dates & Renewal Cycle",
        value: `Close: ${formatUtcDate(target.customDeadline ?? target.closeDate)} | Open: ${formatUtcDate(target.openDate)}${target.renewalPeriod ? ` | Renewal: ${target.renewalPeriod}` : ""}`,
      },
      {
        label: "Geographic Coverage",
        value: `${target.geographyScope}${target.states.length > 0 ? ` (${target.states.slice(0, 8).join(", ")}${target.states.length > 8 ? ` +${target.states.length - 8} more` : ""})` : ""}`,
      },
      {
        label: "Target Audience",
        value:
          target.audienceTypes.length > 0
            ? target.audienceTypes.join(", ")
            : "See agency eligibility section",
      },
      ...(target.pipelineStage
        ? [
            {
              label: "Saved Pipeline Stage",
              value: `${STAGE_LABEL_MAP[target.pipelineStage]} (Priority: ${
                PRIORITY_LABEL_MAP[target.pipelinePriority ?? "medium"] ?? "Medium"
              })`,
            },
            {
              label: "Confirmation / Portal Ref #",
              value:
                target.portalSubmissionRef ||
                "________________________ (Fill when submitted)",
            },
          ]
        : [
            {
              label: "Agency Confirmation Ref #",
              value: "________________________ (Record tracking ID here after filing)",
            },
            {
              label: "Submitted Date / Reviewer",
              value: "____ / ____ / ______ | Caseworker: ________________",
            },
          ]),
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

  engine.drawSectionHeading("Eligibility & Income Rules");
  const eligParas: string[] = [];
  if (target.eligibilitySummary) eligParas.push(target.eligibilitySummary);
  if (target.incomeRequirements) {
    eligParas.push(`Income / Financial Threshold: ${target.incomeRequirements}`);
  }
  if (eligParas.length > 0) {
    engine.drawFlowingParagraphs(eligParas);
  }
  if (target.eligibilityCriteria.length > 0) {
    engine.drawFlowingParagraphs(target.eligibilityCriteria, { bullet: true });
  } else if (eligParas.length === 0) {
    engine.drawFlowingParagraphs([
      "Verify detailed household, residency, or entity criteria directly on the official portal above.",
    ]);
  }

  for (const notice of target.notices) {
    engine.drawCallout({
      title: `Agency Notice: ${notice.title}`,
      tone: notice.severity === "info" ? "info" : "warn",
      lines: [notice.body],
    });
  }

  if (target.pipelineStage === "archived" && target.appealGuide) {
    engine.drawCallout({
      title: `Appeal & Reconsideration Guide: ${target.appealGuide.programArea}`,
      tone: "warn",
      lines: [
        `Typical Window: ${target.appealGuide.typicalWindow}`,
        ...target.appealGuide.actionSteps.map((s, idx) => `${idx + 1}. ${s}`),
        `Free Help: ${target.appealGuide.freeAdvocateLabel} | ${target.appealGuide.scamWarning}`,
      ],
    });
  }

  engine.drawSectionHeading("Printable Document Readiness Checklist");
  engine.drawChecklist(target.checklistItems);

  if (target.applicationProcedure.length > 0) {
    engine.drawSectionHeading("Step-by-Step Application Procedure");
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
    engine.drawTable(cols, rows, { fontSize: 8 });
  }

  if (target.notes) {
    engine.drawSectionHeading("Personal Planning Notes");
    engine.drawCallout({
      title: "Saved Workspace Notes",
      tone: "info",
      lines: [target.notes],
    });
  }

  const buffer = await engine.finalizeToBuffer();
  return {
    buffer,
    filename: sanitizeDownloadFilename(
      `findgovaid-packet-${target.title.slice(0, 48)}-${engine.generatedDateIso}.pdf`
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
 * Template 3: Side-by-Side Comparison Matrix (Landscape, 2-4 columns per sheet).
 * Automatically chunks 5-6 Premium items into clean multi-page groups so columns
 * never squeeze or overlap.
 */
export async function buildComparisonMatrixPdf(params: {
  userName: string;
  planTier: PlanTier;
  programs: CompareProgramRow[];
}): Promise<GeneratedPdfResult> {
  const engine = new PdfLayoutEngine({
    landscape: true,
    title: "FindGovAid Side-by-Side Program Comparison",
  });

  engine.drawDocumentHeader({
    kicker: "FindGovAid Decision Matrix",
    title: "Side-by-Side Aid & Grant Comparison",
    subtitle:
      "Clean attribute matrix across selected programs to compare award ranges, deadlines, loan-vs-grant rules, and document load.",
    meta: [
      { label: "Prepared For", value: params.userName },
      { label: "Membership Plan", value: formatPlanLabel(params.planTier) },
      { label: "Programs Compared", value: String(params.programs.length) },
      { label: "Export Date (UTC)", value: engine.generatedDateIso },
    ],
  });

  // Render at most 4 programs side-by-side per matrix so every column stays spacious (~145pt+)
  const chunkSize = 4;
  for (let start = 0; start < params.programs.length; start += chunkSize) {
    const group = params.programs.slice(start, start + chunkSize);
    if (start > 0) {
      engine.addNewPage();
    }
    if (params.programs.length > chunkSize) {
      engine.drawSectionHeading(
        `Comparison Matrix (${start + 1} - ${start + group.length} of ${params.programs.length})`
      );
    }

    const attrColW = 128;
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
      warnIf?: (group: CompareProgramRow[]) => boolean;
    }> = [
      { label: "Administering Agency", getter: (p) => p.department || "See portal" },
      { label: "Category", getter: (p) => p.categoryTitle },
      {
        label: "Level & Coverage",
        getter: (p) => `${p.governmentLevel} | ${p.statesSummary}`,
      },
      {
        label: "Aid Classification",
        getter: (p) => p.aidTypeLabel,
        warnIf: (grp) => grp.some((g) => g.isLoanNotGrant),
      },
      { label: "Benefit / Award", getter: (p) => p.benefitRange },
      { label: "Status & Deadline", getter: (p) => `${p.status} | ${p.closeDateText}` },
      { label: "Eligibility Rules", getter: (p) => p.eligibilitySummary },
      { label: "Required Docs", getter: (p) => p.docsSummary },
      { label: "Workspace Stage", getter: (p) => p.pipelineStageText },
    ];

    const matrixRows: TableRowSpec[] = attributes.map((attr) => {
      const cells: Record<string, string> = { attribute: attr.label };
      group.forEach((prog, idx) => {
        cells[`p${idx}`] = attr.getter(prog);
      });
      return {
        cells,
        highlightTone: attr.warnIf?.(group) ? "warn" : null,
      };
    });

    // Dedicated Full-Width Clickable Portal Links section right below matrix rows
    // so long URLs are always 100% clickable and never truncated inside narrow columns.
    engine.drawTable(columns, matrixRows, { fontSize: 8.1 });

    engine.drawSectionHeading("Direct Official Portals for Compared Programs", 40);
    engine.drawKeyValueGrid(
      group.map((prog) => ({
        label: prog.title,
        value: prog.officialUrl || "Official portal URL not listed",
        link: prog.officialUrl,
      })),
      Math.min(2, group.length)
    );
  }

  const buffer = await engine.finalizeToBuffer();
  return {
    buffer,
    filename: sanitizeDownloadFilename(
      `findgovaid-compare-${params.programs.length}-programs-${engine.generatedDateIso}.pdf`
    ),
    itemCount: params.programs.length,
    targetIds: params.programs.map((p) => p.id),
    titleSummary: `Comparison (${params.programs.length} programs)`,
  };
}

/**
 * Helper converting an Opportunity doc (optionally paired with a PipelineItem doc)
 * into a unified BriefExportTarget without fabricating any missing fields.
 */
function formatHumanEnum(raw: string | null | undefined, fallback = "Not specified"): string {
  if (!raw) return fallback;
  const cleaned = String(raw).replace(/_/g, " ").trim();
  if (!cleaned) return fallback;
  return cleaned.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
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
    (pipelineItem?.estimatedAwardUsd
      ? `Est. ${formatCurrency(pipelineItem.estimatedAwardUsd)}`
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
    customDeadline: pipelineItem?.customDeadlineAt ?? pipelineItem?.agencyCloseDate ?? null,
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
