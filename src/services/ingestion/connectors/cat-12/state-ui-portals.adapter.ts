import { STATE_UI_RULES } from "@/config/geography/state-ui-rules";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_ui_cat12";

interface BlsBatchRes {
  Results?: {
    series?: Array<{
      seriesID?: string;
      data?: Array<{ year?: string; periodName?: string; value?: string }>;
    }>;
  };
}

async function fetchBlsRatesByFips(): Promise<
  Map<string, { rate: number; period: string }>
> {
  const out = new Map<string, { rate: number; period: string }>();
  try {
    for (let i = 0; i < STATE_UI_RULES.length; i += 25) {
      const chunk = STATE_UI_RULES.slice(i, i + 25);
      const res = await fetchJsonWithRetry<BlsBatchRes>(
        "https://api.bls.gov/publicAPI/v2/timeseries/data/",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            seriesid: chunk.map((s) => `LASST${s.fips}0000000000003`),
            startyear: "2026",
            endyear: "2026",
          }),
          timeoutMs: 12000,
          delayAfterMs: 150,
        }
      );

      for (const s of res.Results?.series ?? []) {
        const pt = s.data?.[0];
        if (!s.seriesID || !pt?.value) continue;
        const fips = s.seriesID.slice(5, 7);
        const val = Number(pt.value);
        if (Number.isFinite(val)) {
          out.set(fips, {
            rate: val,
            period: `${pt.periodName ?? "Latest"} ${pt.year ?? "2026"}`,
          });
        }
      }
    }
  } catch {
    // Fall back gracefully to baseline state figures
  }
  return out;
}

export async function syncStateUiCat12(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const blsMap = await fetchBlsRatesByFips();

  for (const rule of STATE_UI_RULES) {
    const bls = blsMap.get(rule.fips) ?? {
      rate: rule.baselineUnemploymentPct,
      period: "October 2026 (BLS Baseline)",
    };

    const externalId = `state-ui-${rule.state.toLowerCase()}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: { rule, bls },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const stcLabel = rule.stcWorkSharing ? "Yes (STC Work-Sharing)" : "Not Offered";
    const seaLabel = rule.seaSelfEmployment ? "Yes (SEA Startup Track)" : "No";
    const waitingLabel = rule.waitingWeekRequired
      ? "1 unpaid waiting week"
      : "No waiting week";

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat12:state-ui:${rule.state}`,
      slug: `${toSlug(rule.stateName)}-unemployment-insurance-benefits-${rule.state.toLowerCase()}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "unemployment_benefits_insurance",
      tags: [
        "state-ui",
        rule.state.toLowerCase(),
        ...(rule.stcWorkSharing ? ["stc-work-sharing"] : []),
        ...(rule.seaSelfEmployment ? ["sea-self-employment"] : []),
      ],
      entityType: "programme",
      sourceClassification: "government",
      title: `${rule.stateName} Unemployment Insurance (${rule.state}) — Up to $${rule.maxWeeklyUsd}/wk`,
      summary: `Official ${rule.stateName} Unemployment Insurance portal (${rule.agencyName}). Weekly benefit $${rule.minWeeklyUsd}–$${rule.maxWeeklyUsd}/wk for up to ${rule.maxWeeks} weeks; ${waitingLabel}; BLS rate ${bls.rate}% (${bls.period}).`,
      description: `Workers whose wages were earned in ${rule.stateName} file Unemployment Insurance and Disaster Unemployment Assistance (DUA) claims directly through ${rule.agencyName}. Weekly benefits range from $${rule.minWeeklyUsd} to $${rule.maxWeeklyUsd} for up to ${rule.maxWeeks} weeks (${waitingLabel}). Short-Time Compensation (Work-Sharing): ${stcLabel}. Self-Employment Assistance: ${seaLabel}.`,
      department: rule.agencyName,
      geography: { country: "US", scope: "state", states: [rule.state], level: "state" },
      audienceTypes: ["individual", "business"],
      assistanceType: "cash",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: `$${rule.minWeeklyUsd} – $${rule.maxWeeklyUsd}/wk · up to ${rule.maxWeeks} wks`,
        minAmount: rule.minWeeklyUsd,
        maxAmount: rule.maxWeeklyUsd,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary: `Must have worked in ${rule.stateName} during the 4-quarter base period, separated through no fault of your own, and meet weekly work-search and earnings thresholds.`,
      },
      requiredDocuments: [
        "Government photo ID & SSN",
        `Last 18 months of ${rule.stateName} / multi-state employers & W-2 wages`,
        "Reason for separation / layoff documentation",
      ],
      dates: { isOngoing: true, renewalPeriod: "weekly_certification" },
      status: "open",
      officialApplicationUrl: rule.portalUrl,
      officialSourceUrl: rule.portalUrl,
      keyFacts: [
        { label: "Weekly Range", value: `$${rule.minWeeklyUsd}–$${rule.maxWeeklyUsd}/wk`, tone: "highlight" },
        { label: "Max Weeks", value: `${rule.maxWeeks} weeks`, tone: "neutral" },
        { label: `BLS Rate (${rule.state})`, value: `${bls.rate}% (${bls.period})`, tone: "highlight" },
        { label: "Work-Sharing (STC)", value: rule.stcWorkSharing ? "Available" : "No", tone: "neutral" },
      ],
      structuredTables: [
        {
          title: `${rule.stateName} Unemployment Insurance Rules`,
          columns: ["Rule", "Value"],
          rows: [
            ["Weekly Benefit Range", `$${rule.minWeeklyUsd} – $${rule.maxWeeklyUsd} USD`],
            ["Maximum Duration", `${rule.maxWeeks} weeks (regular UI)`],
            ["Waiting Week Rule", waitingLabel],
            ["Short-Time Compensation (STC)", stcLabel],
            ["Self-Employment Assistance (SEA)", seaLabel],
            ["State Unemployment Rate (BLS LAUS)", `${bls.rate}% (${bls.period})`],
            ["Official Claimant Phone", rule.phone],
          ],
        },
      ],
      categorySpecificData: {
        subsection: "unemployment_benefits_insurance",
        supportFormat: "cash_unemployment_benefit",
        aln: "17.225",
        uiBenefitParameters: {
          minWeeklyBenefitUsd: rule.minWeeklyUsd,
          maxWeeklyBenefitUsd: rule.maxWeeklyUsd,
          maxBenefitWeeks: rule.maxWeeks,
          waitingWeekRequired: rule.waitingWeekRequired,
          workSearchRequired: true,
          stcWorkSharingAvailable: rule.stcWorkSharing,
          seaSelfEmploymentAvailable: rule.seaSelfEmployment,
        },
        blsRatePct: bls.rate,
        blsPeriod: bls.period,
        targetJobSeekerGroups: ["recently_laid_off"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const resUpsert = await upsertCanonicalOpportunity(candidate, dryRun);
    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount: STATE_UI_RULES.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
