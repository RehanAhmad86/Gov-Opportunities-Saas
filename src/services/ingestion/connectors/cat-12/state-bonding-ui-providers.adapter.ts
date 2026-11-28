import { STATE_UI_RULES } from "@/config/geography/state-ui-rules";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat12_providers";

// Dedicated Category 12 State UI Agencies & State Federal Bonding Coordinators
// (Zero overlap with Cat 08's local NY/MO/Chicago/LA American Job Centers)
export async function syncCat12Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const records = STATE_UI_RULES.flatMap((rule) => [
    {
      canonicalKey: `cat12:provider:ui-agency:${rule.state}`,
      externalId: `cat12-ui-agency-${rule.state.toLowerCase()}`,
      parentCanonicalKeys: [`cat12:state-ui:${rule.state}`, "cat12:federal:unemployment-insurance-17.225"],
      name: `${rule.agencyName} — Claimant Helpdesk`,
      providerType: "state_ui_agency",
      state: rule.state,
      city: rule.city,
      phone: rule.phone,
      notes: `Official ${rule.stateName} UI & DUA Claims Office ($${rule.minWeeklyUsd}–$${rule.maxWeeklyUsd}/wk · up to ${rule.maxWeeks} wks${rule.stcWorkSharing ? " · STC Work-Sharing" : ""}).`,
      officialUrl: rule.portalUrl,
    },
    {
      canonicalKey: `cat12:provider:bonding:${rule.state}`,
      externalId: `cat12-bonding-${rule.state.toLowerCase()}`,
      parentCanonicalKeys: ["cat12:federal:federal-bonding-program"],
      name: `${rule.stateName} Federal Bonding Program Coordinator (${rule.state})`,
      providerType: "federal_bonding_coordinator",
      state: rule.state,
      city: rule.city,
      phone: rule.phone,
      notes: `Issues free $5,000–$25,000 6-month DOL employer fidelity bonds in ${rule.stateName} for justice-involved & at-risk job seekers.`,
      officialUrl: rule.bondingUrl,
    },
  ]);

  for (const rec of records) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: rec.externalId,
      payload: rec,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const resUpsert = await upsertServiceProvider(
      {
        canonicalKey: rec.canonicalKey,
        sourceKey: SOURCE_KEY,
        externalId: rec.externalId,
        parentCanonicalKeys: rec.parentCanonicalKeys,
        primaryCategory: "12",
        name: rec.name,
        providerType: rec.providerType,
        sourceClassification: "government",
        status: "open",
        geography: {
          state: rec.state,
          city: rec.city,
        },
        phone: rec.phone,
        notes: rec.notes,
        officialUrl: rec.officialUrl,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount: records.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
