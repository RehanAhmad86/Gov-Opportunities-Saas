import { FplGuidelineModel } from "@/models/FplGuideline";
import type { StructuredTable } from "@/types/ingestion";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

interface RegionMeta {
  code: "us" | "ak" | "hi";
  titlePrefix: string;
}

const REGIONS: RegionMeta[] = [
  { code: "us", titlePrefix: "48 Contiguous States & DC" },
  { code: "ak", titlePrefix: "Alaska (AK)" },
  { code: "hi", titlePrefix: "Hawaii (HI)" },
];

export async function buildFplIncomeTables(params: {
  year: number;
  percentFpl: number;
  programLabel: string;
}): Promise<StructuredTable[]> {
  const docs = await FplGuidelineModel.find({ year: params.year })
    .sort({ state: 1, householdSize: 1 })
    .lean();

  if (docs.length === 0) return [];

  const multiplier = params.percentFpl / 100;
  const tables: StructuredTable[] = [];

  for (const region of REGIONS) {
    const regionRows = docs
      .filter((d) => d.state === region.code)
      .sort((a, b) => a.householdSize - b.householdSize);

    if (regionRows.length < 2) continue;

    const rows: string[][] = regionRows.map((entry) => {
      const annual = Math.round(entry.incomeUsd * multiplier);
      const monthly = Math.round(annual / 12);
      return [
        `${entry.householdSize} ${entry.householdSize === 1 ? "Person" : "People"}`,
        USD.format(monthly),
        USD.format(annual),
      ];
    });

    const last = regionRows[regionRows.length - 1];
    const prev = regionRows[regionRows.length - 2];
    const baseIncrement = Math.max(0, last.incomeUsd - prev.incomeUsd);
    const scaledAnnualInc = Math.round(baseIncrement * multiplier);
    const scaledMonthlyInc = Math.round(scaledAnnualInc / 12);

    rows.push([
      "9+ (Add per extra person)",
      `+${USD.format(scaledMonthlyInc)}/mo`,
      `+${USD.format(scaledAnnualInc)}/yr`,
    ]);

    tables.push({
      title: `${params.year} ${params.programLabel} Income Limits (${params.percentFpl}% FPL) — ${region.titlePrefix}`,
      caption: `Computed from ${params.year} HHS Federal Poverty Guidelines (+${USD.format(scaledAnnualInc)}/yr per member beyond 8); confirm exact state/USDA COLA rounding on the official agency portal.`,
      columns: ["Household Size", "Max Monthly Gross", "Max Annual Gross"],
      rows,
    });
  }

  return tables;
}
