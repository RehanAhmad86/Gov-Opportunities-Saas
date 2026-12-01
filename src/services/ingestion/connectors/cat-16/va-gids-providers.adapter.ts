import { STATE_VET_DISABILITY_PORTALS } from "@/config/geography/state-vet-disability-portals";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { smartTitleCase } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat16_providers";

interface GidsInstitutionItem {
  attributes?: {
    name?: string;
    facility_code?: string;
    city?: string;
    state?: string;
    country?: string;
    type?: string;
    yr?: boolean;
    bah?: number | null;
    dod_bah?: number | null;
    accredited?: boolean;
    student_veteran?: boolean;
  };
}

interface GidsApiResponse {
  data?: GidsInstitutionItem[];
}

function formatUsPhone(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length < 10) return undefined;
  digits = digits.slice(0, 10);
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

export async function syncCat16Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const records: Array<{
    canonicalKey: string;
    externalId: string;
    parentCanonicalKeys: string[];
    name: string;
    providerType: string;
    sourceClassification: "government" | "nonprofit_community";
    state: string;
    city: string;
    phone?: string;
    notes: string;
    officialUrl: string;
  }> = [
    ...STATE_VET_DISABILITY_PORTALS.map((st) => ({
      canonicalKey: `cat16:provider:state-dva:${st.state}`,
      externalId: `cat16-state-dva-${st.state.toLowerCase()}`,
      parentCanonicalKeys: [
        `cat16:state-vet-dis:${st.state}`,
        "cat16:federal:va-disability-compensation-pact-act",
        "cat16:federal:able-529a-accounts-age-46-rule",
      ],
      name: st.dvaName,
      providerType: "state_dva_office",
      sourceClassification: "government" as const,
      state: st.state,
      city: st.dvaCity,
      phone: formatUsPhone(st.dvaPhone),
      notes: `${st.stateName} State Dept. of Veterans Affairs (NASDVA). Property Relief: ${st.vetPropertyTaxSummary} Tuition: ${st.stateVetEducationBenefit}.`.slice(
        0,
        500
      ),
      officialUrl: st.dvaUrl,
    })),
    {
      canonicalKey: "cat16:provider:va-accredited-reps",
      externalId: "cat16-va-accredited-reps",
      parentCanonicalKeys: [
        "cat16:federal:va-disability-compensation-pact-act",
        "cat16:federal:va-pension-aid-and-attendance-dic",
      ],
      name: "VA Accredited VSO & County CVSO Representative Finder",
      providerType: "veteran_crisis_accredited_hub",
      sourceClassification: "government",
      state: "DC",
      city: "Washington",
      phone: "800-827-1000",
      notes:
        "Official VA directory to locate free accredited Veterans Service Organization (VSO) and County VSO claims reps. Never pay unaccredited claim sharks.",
      officialUrl: "https://www.va.gov/get-help-from-accredited-representative/",
    },
    {
      canonicalKey: "cat16:provider:va-veterans-crisis-line-988",
      externalId: "cat16-va-crisis-line",
      parentCanonicalKeys: ["cat16:federal:va-healthcare-pcafc-champva-vet-centers"],
      name: "Veterans Crisis Line (Dial 988 then Press 1) & Vet Centers",
      providerType: "veteran_crisis_accredited_hub",
      sourceClassification: "government",
      state: "DC",
      city: "Washington",
      phone: "800-273-8255",
      notes:
        "Free, confidential 24/7 crisis support for veterans, service members, and families via 988 (Press 1), text 838255, or local VA Vet Centers.",
      officialUrl: "https://www.va.gov/health-care/",
    },
    {
      canonicalKey: "cat16:provider:ilru-cils-national",
      externalId: "cat16-ilru-cils",
      parentCanonicalKeys: ["cat16:federal:state-vr-84-126-cils-and-ndrn"],
      name: "ILRU National Directory of Centers for Independent Living (CILs)",
      providerType: "disability_cil_vr_hub",
      sourceClassification: "nonprofit_community",
      state: "TX",
      city: "Houston",
      notes:
        "Locate 400+ federally funded consumer-controlled Centers for Independent Living offering peer advocacy, independent living skills, and transition aid.",
      officialUrl: "https://www.ilru.org/projects/cil-net/cil-center-and-association-directory",
    },
    {
      canonicalKey: "cat16:provider:ndrn-protection-advocacy",
      externalId: "cat16-ndrn-pa",
      parentCanonicalKeys: ["cat16:federal:state-vr-84-126-cils-and-ndrn"],
      name: "NDRN Protection & Advocacy (P&A) & Client Assistance Programs (CAP)",
      providerType: "disability_cil_vr_hub",
      sourceClassification: "nonprofit_community",
      state: "DC",
      city: "Washington",
      phone: "202-408-9514",
      notes:
        "State-designated P&A agencies in all 50 states & DC providing free legal disability advocacy and Client Assistance Program (VR 84.161) representation.",
      officialUrl: "https://www.ndrn.org/about/ndrn-member-agencies/",
    },
    {
      canonicalKey: "cat16:provider:ssa-ticket-to-work-choosework",
      externalId: "cat16-ssa-choosework",
      parentCanonicalKeys: ["cat16:federal:ssa-ssdi-disability-insurance"],
      name: "SSA Ticket to Work & WIPA Benefits Counseling Directory",
      providerType: "disability_cil_vr_hub",
      sourceClassification: "government",
      state: "MD",
      city: "Baltimore",
      phone: "866-968-7842",
      notes:
        "Official Employment Network (EN) & Work Incentives Planning and Assistance (WIPA) finder for SSDI/SSI recipients returning to work.",
      officialUrl: "https://choosework.ssa.gov/",
    },
    {
      canonicalKey: "cat16:provider:able-nrc-national",
      externalId: "cat16-able-nrc",
      parentCanonicalKeys: ["cat16:federal:able-529a-accounts-age-46-rule"],
      name: "ABLE National Resource Center (50-State §529A Plan Comparison)",
      providerType: "disability_cil_vr_hub",
      sourceClassification: "nonprofit_community",
      state: "DC",
      city: "Washington",
      notes:
        "Compare state §529A ABLE programs, 2026 onset age <46 eligibility, investment options, and state tax deductions nationwide.",
      officialUrl: "https://www.ablenrc.org/",
    },
  ];

  // Fetch live GI Bill-approved schools from VA GIDS API (va.gov/gids/v1/institutions)
  const searchTerms = ["state university", "technical college"];
  const seenFacilities = new Set<string>();
  const perStateCount = new Map<string, number>();

  for (const term of searchTerms) {
    try {
      const url = `https://www.va.gov/gids/v1/institutions?name=${encodeURIComponent(
        term
      )}&per_page=80`;
      const res = await fetchJsonWithRetry<GidsApiResponse>(url, {
        timeoutMs: 15000,
        delayAfterMs: 250,
      });

      for (const item of res.data ?? []) {
        const a = item.attributes;
        const fc = a?.facility_code?.trim();
        const rawName = a?.name?.trim();
        const city = a?.city?.trim();
        const state = a?.state?.trim().toUpperCase();
        const country = a?.country?.trim().toUpperCase();
        if (
          !fc ||
          seenFacilities.has(fc) ||
          !rawName ||
          !city ||
          !state ||
          state.length !== 2 ||
          (country && country !== "USA")
        ) {
          continue;
        }
        const curCount = perStateCount.get(state) ?? 0;
        if (curCount >= 5) continue;
        perStateCount.set(state, curCount + 1);
        seenFacilities.add(fc);

        const bahPart =
          typeof a?.bah === "number" && a.bah > 0
            ? ` Monthly Housing Allowance (MHA): $${a.bah.toLocaleString("en-US")}/mo.`
            : "";
        const yrPart = a?.yr ? " Yellow Ribbon Participant." : "";

        records.push({
          canonicalKey: `cat16:provider:gids:${fc}`,
          externalId: `va-gids-${fc}`,
          parentCanonicalKeys: [
            "cat16:federal:va-post911-gi-bill-ch33-yellow-ribbon",
            "cat16:federal:va-vre-chapter-31-and-dol-vets",
          ],
          name: smartTitleCase(rawName).slice(0, 195),
          providerType: "va_gids_institution",
          sourceClassification: "government",
          state,
          city: smartTitleCase(city),
          notes: `VA GIDS GI Bill Approved School (Code ${fc}).${yrPart}${bahPart}`.slice(
            0,
            500
          ),
          officialUrl: `https://www.va.gov/education/gi-bill-comparison-tool/institution/${fc}`,
        });

        if (seenFacilities.size >= 85) break;
      }
    } catch (err) {
      errors.push({
        externalId: `gids-${term}`,
        fieldPath: "gids_fetch",
        reason: err instanceof Error ? err.message : "Failed VA GIDS lookup",
      });
    }
    if (seenFacilities.size >= 85) break;
  }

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

    const up = await upsertServiceProvider(
      {
        canonicalKey: rec.canonicalKey,
        sourceKey: SOURCE_KEY,
        externalId: rec.externalId,
        parentCanonicalKeys: rec.parentCanonicalKeys,
        primaryCategory: "16",
        name: rec.name,
        providerType: rec.providerType,
        sourceClassification: rec.sourceClassification,
        status: "open",
        geography: {
          state: rec.state,
          city: rec.city,
        },
        ...(rec.phone ? { phone: rec.phone } : {}),
        notes: rec.notes,
        officialUrl: rec.officialUrl,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (up.action === "quarantined") {
      errors.push(...up.errors);
    } else if (up.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 && unchangedSkipped === 0 ? "failed" : "completed",
    fetchedCount: records.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
