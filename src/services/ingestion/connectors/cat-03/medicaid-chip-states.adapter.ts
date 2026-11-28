import { US_STATES_AND_DC, resolveFplRegionFromState } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { FplGuidelineModel } from "@/models/FplGuideline";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "medicaid_chip_states";

const STATE_NAME_TO_CODE = new Map(
  US_STATES_AND_DC.map((s) => [s.name.toUpperCase(), s.code])
);

const STATE_MEDICAID_PORTALS: Record<string, string> = {
  AL: "https://medicaid.alabama.gov/",
  AK: "https://health.alaska.gov/dpa/Pages/medicaid/",
  AZ: "https://www.azahcccs.gov/",
  AR: "https://humanservices.arkansas.gov/divisions-shared-services/medical-services/",
  CA: "https://www.dhcs.ca.gov/services/medi-cal",
  CO: "https://hcpf.colorado.gov/",
  CT: "https://portal.ct.gov/husky",
  DE: "https://dhss.delaware.gov/dhss/dmma/",
  DC: "https://dhcf.dc.gov/",
  FL: "https://ahca.myflorida.com/medicaid",
  GA: "https://medicaid.georgia.gov/",
  HI: "https://medquest.hawaii.gov/",
  ID: "https://healthandwelfare.idaho.gov/services-programs/medicaid-health",
  IL: "https://hfs.illinois.gov/",
  IN: "https://www.in.gov/medicaid/",
  IA: "https://hhs.iowa.gov/programs/welcome-iowa-medicaid",
  KS: "https://www.kancare.ks.gov/",
  KY: "https://www.chfs.ky.gov/agencies/dms/Pages/default.aspx",
  LA: "https://ldh.la.gov/medicaid",
  ME: "https://www.maine.gov/dhhs/oms",
  MD: "https://health.maryland.gov/mmcp/",
  MA: "https://www.mass.gov/orgs/masshealth",
  MI: "https://www.michigan.gov/mdhhs/assistance-programs/medicaid",
  MN: "https://mn.gov/dhs/people-we-serve/adults/health-care/health-care-programs/",
  MS: "https://medicaid.ms.gov/",
  MO: "https://mydss.mo.gov/healthcare",
  MT: "https://dphhs.mt.gov/MontanaHealthcarePrograms",
  NE: "https://dhhs.ne.gov/Pages/Medicaid.aspx",
  NV: "https://dwss.nv.gov/Medical/Medical/",
  NH: "https://www.dhhs.nh.gov/programs-services/medicaid",
  NJ: "https://njfamilycare.dhs.state.nj.us/",
  NM: "https://www.hca.nm.gov/lookingforassistance/medicaid/",
  NY: "https://nystateofhealth.ny.gov/",
  NC: "https://medicaid.ncdhhs.gov/",
  ND: "https://www.hhs.nd.gov/healthcare/medicaid",
  OH: "https://medicaid.ohio.gov/",
  OK: "https://oklahoma.gov/ohca.html",
  OR: "https://www.oregon.gov/oha/hsd/ohp/",
  PA: "https://www.pa.gov/en/agencies/dhs/resources/medicaid.html",
  RI: "https://eohhs.ri.gov/",
  SC: "https://www.scdhhs.gov/",
  SD: "https://dss.sd.gov/medicaid/",
  TN: "https://www.tn.gov/tenncare.html",
  TX: "https://www.hhs.texas.gov/services/health/medicaid-chip",
  UT: "https://medicaid.utah.gov/",
  VT: "https://dvha.vermont.gov/",
  VA: "https://www.coverva.org/",
  WA: "https://www.hca.wa.gov/free-or-low-cost-health-care/i-need-medical-apple-health",
  WV: "https://dhhr.wv.gov/bms/",
  WI: "https://www.dhs.wisconsin.gov/badgercareplus/index.htm",
  WY: "https://health.wyo.gov/healthcarefin/medicaid/",
};

interface MedicaidRow {
  state?: string;
  medicaid_ages_01?: string;
  medicaid_ages_15?: string;
  medicaid_ages_618?: string;
  separate_chip?: string;
  pregnant_women_medicaid?: string;
  parentcaretaker?: string;
  expansion_to_adults?: string;
}

interface MedicaidRes {
  results?: MedicaidRow[];
}

function parsePct(raw?: string): number | null {
  if (!raw) return null;
  const m = raw.match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

export async function syncMedicaidChipStatesCat03(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const [medRes, fplRows] = await Promise.all([
    fetchJsonWithRetry<MedicaidRes>(
      "https://data.medicaid.gov/api/1/datastore/query/d7e4cccb-1c56-5b5d-acce-5e7744c6d3b4/0?limit=60",
      { timeoutMs: 20000 }
    ),
    FplGuidelineModel.find({ year: 2026 }).sort({ householdSize: 1 }).lean(),
  ]);

  const fplMap = new Map<string, number>();
  for (const r of fplRows) {
    fplMap.set(`${r.state}:${r.householdSize}`, r.incomeUsd);
  }

  const rows = medRes.results ?? [];

  for (const row of rows) {
    const stateName = row.state?.trim() ?? "";
    const stateCode = STATE_NAME_TO_CODE.get(stateName.toUpperCase());
    if (!stateCode) continue;

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: `medicaid-${stateCode}`,
      payload: row,
      mapperVersion: MAPPER_VERSION,
      fplReferenceYear: 2026,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const ages01Pct = parsePct(row.medicaid_ages_01);
    const ages15Pct = parsePct(row.medicaid_ages_15);
    const ages618Pct = parsePct(row.medicaid_ages_618);
    const chipPct = parsePct(row.separate_chip);
    const pregPct = parsePct(row.pregnant_women_medicaid);
    const parentPct = parsePct(row.parentcaretaker);
    const isExpanded = /^yes$/i.test((row.expansion_to_adults ?? "").trim());

    const fplRegion = resolveFplRegionFromState(stateCode);
    const fplHh1 = fplMap.get(`${fplRegion}:1`) ?? 15960;
    const fplHh3 = fplMap.get(`${fplRegion}:3`) ?? 27320;

    const fmtUsd = (pct: number | null, hhBase: number) =>
      pct !== null ? `$${Math.round((hhBase * pct) / 100).toLocaleString("en-US")}/yr` : "N/A";

    const portalUrl =
      STATE_MEDICAID_PORTALS[stateCode] ?? "https://www.healthcare.gov/medicaid-chip/";

    const maxChildPct = Math.max(ages01Pct ?? 0, ages15Pct ?? 0, ages618Pct ?? 0, chipPct ?? 0);
    const expansionLabel = isExpanded ? "Expanded (138% FPL)" : "Not Expanded";

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat03:state:${stateCode}:medicaid-chip`,
      slug: `${stateCode.toLowerCase()}-medicaid-and-chip-eligibility`,
      sourceKey: SOURCE_KEY,
      externalId: `medicaid-${stateCode}`,
      fieldOwnership: "api_authoritative",
      primaryCategory: "03",
      subsection: "public_health_coverage",
      tags: [
        "Medicaid",
        "CHIP",
        stateCode,
        isExpanded ? "Adult Expansion 138% FPL" : "Non-Expansion",
      ],
      entityType: "programme",
      sourceClassification: "government",
      title: `${stateName} Medicaid & CHIP Coverage`,
      summary: `Official ${stateName} Medicaid & CHIP % FPL income thresholds: Children up to ${maxChildPct}% FPL, Pregnant Women ${row.pregnant_women_medicaid || "varies"}, Adult Expansion: ${expansionLabel}.`,
      department: `${stateName} Medicaid & CHIP Agency`,
      geography: {
        country: "US",
        scope: "state",
        states: [stateCode],
        level: "state",
      },
      audienceTypes: ["individual", "family", "senior", "disability"],
      assistanceType: "free_service",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: `Kids ≤${maxChildPct}% FPL · Adults: ${expansionLabel}`,
        kind: "in_kind_service",
      },
      eligibility: {
        incomeRequirements: `Children ≤${maxChildPct}% FPL | Pregnant ≤${row.pregnant_women_medicaid ?? "varies"} | Adults: ${expansionLabel}`,
      },
      dates: { isOngoing: true, renewalPeriod: "Annual renewal" },
      status: "ongoing",
      officialApplicationUrl: portalUrl,
      officialSourceUrl:
        "https://data.medicaid.gov/dataset/d7e4cccb-1c56-5b5d-acce-5e7744c6d3b4",
      keyFacts: [
        { label: "Adult Expansion", value: expansionLabel, tone: isExpanded ? "highlight" : "neutral" },
        { label: "Top Child Limit", value: `${maxChildPct}% FPL` },
      ],
      structuredTables: [
        {
          title: `${stateName} Medicaid & CHIP Income Limits (2026 ASPE FPL Applied)`,
          caption:
            "Percentages sourced live from Data.Medicaid.gov; dollar estimates computed from 2026 HHS Poverty Guidelines.",
          columns: ["Coverage Group", "% FPL Limit", "Est. 1-Person Cap", "Est. 3-Person Cap"],
          rows: [
            ["Infants (Ages 0–1)", row.medicaid_ages_01 ?? "—", fmtUsd(ages01Pct, fplHh1), fmtUsd(ages01Pct, fplHh3)],
            ["Children (Ages 1–5)", row.medicaid_ages_15 ?? "—", fmtUsd(ages15Pct, fplHh1), fmtUsd(ages15Pct, fplHh3)],
            ["Children (Ages 6–18)", row.medicaid_ages_618 ?? "—", fmtUsd(ages618Pct, fplHh1), fmtUsd(ages618Pct, fplHh3)],
            ["Separate CHIP", row.separate_chip ?? "—", fmtUsd(chipPct, fplHh1), fmtUsd(chipPct, fplHh3)],
            ["Pregnant Women (Medicaid)", row.pregnant_women_medicaid ?? "—", fmtUsd(pregPct, fplHh1), fmtUsd(pregPct, fplHh3)],
            ["Parent / Caretaker", row.parentcaretaker ?? "—", fmtUsd(parentPct, fplHh1), fmtUsd(parentPct, fplHh3)],
            ["Adult Expansion (19–64)", isExpanded ? "138% FPL" : "No Expansion", isExpanded ? fmtUsd(138, fplHh1) : "—", isExpanded ? fmtUsd(138, fplHh3) : "—"],
          ],
        },
      ],
      categorySpecificData: {
        aln: "93.778",
        costModel: "zero_premium_medicaid_chip",
        coverageEligibilityFpl: {
          childrenAges0To1PercentFpl: ages01Pct ?? undefined,
          childrenAges1To5PercentFpl: ages15Pct ?? undefined,
          childrenAges6To18PercentFpl: ages618Pct ?? undefined,
          separateChipPercentFpl: chipPct ?? undefined,
          pregnantWomenPercentFpl: pregPct ?? undefined,
          parentCaretakerPercentFpl: parentPct ?? undefined,
          medicaidAdultExpansion: isExpanded,
        },
      },
      mapperVersion: MAPPER_VERSION,
      fplReferenceYear: 2026,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else {
      updatedCount += 1;
      if (res.needsReview) needsReviewCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: rows.length,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
