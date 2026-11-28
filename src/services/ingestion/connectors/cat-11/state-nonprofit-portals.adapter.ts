import { parse } from "csv-parse/sync";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  scrubJunkString,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_nonprofit_cat11";

const CA_GRANTS_CSV_URL =
  "https://publish.data.ca.gov/dataset/e1b1c799-cdd4-4219-af6d-93b79747fffb/resource/111c8c88-21f6-453c-ae2c-b4785a0624f5/download/california-grants-portal-data.csv";

interface StateNonprofitSeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_NONPROFIT_PORTALS: StateNonprofitSeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "Alabama State Council on the Arts & ADECA", portalUrl: "https://arts.alabama.gov/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska State Council on the Arts & DCCED", portalUrl: "https://arts.alaska.gov/" },
  { state: "AZ", stateName: "Arizona", agencyName: "Arizona Commission on the Arts & Community Grants", portalUrl: "https://azarts.gov/" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Arts Council & Dept. of Heritage", portalUrl: "https://www.arkansasheritage.com/" },
  { state: "CA", stateName: "California", agencyName: "California Arts Council & Grants Portal", portalUrl: "https://arts.ca.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado Creative Industries & DOLA Grants", portalUrl: "https://oedit.colorado.gov/" },
  { state: "CT", stateName: "Connecticut", agencyName: "CT Office of the Arts & OPM Nonprofit Grants", portalUrl: "https://portal.ct.gov/decd" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Division of the Arts & OMB Grants", portalUrl: "https://arts.delaware.gov/" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC Commission on the Arts and Humanities", portalUrl: "https://dcarts.dc.gov/" },
  { state: "FL", stateName: "Florida", agencyName: "Florida Division of Arts and Culture", portalUrl: "https://dos.fl.gov/cultural/" },
  { state: "GA", stateName: "Georgia", agencyName: "Georgia Council for the Arts & DCA", portalUrl: "https://gaarts.org/" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii State Foundation on Culture & Arts", portalUrl: "https://sfca.hawaii.gov/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho Commission on the Arts & Serve Idaho", portalUrl: "https://arts.idaho.gov/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois Arts Council & DCEO Community Grants", portalUrl: "https://arts.illinois.gov/" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana Arts Commission & OCRA Nonprofit Grants", portalUrl: "https://www.in.gov/arts/" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa Arts Council & IEDA Community Grants", portalUrl: "https://culture.iowaeda.com/" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas Creative Arts Industries Commission", portalUrl: "https://www.kansascommerce.gov/" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky Arts Council & Serve Kentucky", portalUrl: "https://artscouncil.ky.gov/" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana Division of the Arts", portalUrl: "https://www.crt.state.la.us/" },
  { state: "ME", stateName: "Maine", agencyName: "Maine Arts Commission & DECD", portalUrl: "https://mainearts.maine.gov/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland State Arts Council & DHCD Community", portalUrl: "https://msac.org/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "Mass Cultural Council & One Stop Grants", portalUrl: "https://massculturalcouncil.org/" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan Arts & Culture Council (MACC)", portalUrl: "https://www.michiganbusiness.org/" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota State Arts Board & DEED Grants", portalUrl: "https://www.arts.state.mn.us/" },
  { state: "MS", stateName: "Mississippi", agencyName: "Mississippi Arts Commission", portalUrl: "https://arts.ms.gov/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Arts Council & DED Neighborhood Assistance", portalUrl: "https://www.missouriartscouncil.org/" },
  { state: "MT", stateName: "Montana", agencyName: "Montana Arts Council", portalUrl: "https://art.mt.gov/" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska Arts Council & DED Community Grants", portalUrl: "https://www.artscouncil.nebraska.gov/" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Arts Council & OHM Nonprofit Support", portalUrl: "https://www.nvartscouncil.org/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "NH State Council on the Arts & CDFA Tax Credits", portalUrl: "https://www.nh.gov/nharts/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "NJ State Council on the Arts & DCA Grants", portalUrl: "https://www.artscouncil.nj.gov/" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico Arts & DCA", portalUrl: "https://www.nmarts.org/" },
  { state: "NY", stateName: "New York", agencyName: "NYSCA (NY State Council on the Arts) & Grants Gateway", portalUrl: "https://arts.ny.gov/" },
  { state: "NC", stateName: "North Carolina", agencyName: "North Carolina Arts Council", portalUrl: "https://www.ncarts.org/" },
  { state: "ND", stateName: "North Dakota", agencyName: "North Dakota Council on the Arts", portalUrl: "https://www.arts.nd.gov/" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio Arts Council & ServeOhio", portalUrl: "https://oac.ohio.gov/" },
  { state: "OK", stateName: "Oklahoma", agencyName: "Oklahoma Arts Council", portalUrl: "https://arts.ok.gov/" },
  { state: "OR", stateName: "Oregon", agencyName: "Oregon Arts Commission & Cultural Trust", portalUrl: "https://www.oregonartscommission.org/" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "Pennsylvania Council on the Arts & DCED", portalUrl: "https://www.arts.pa.gov/" },
  { state: "RI", stateName: "Rhode Island", agencyName: "Rhode Island State Council on the Arts (RISCA)", portalUrl: "https://arts.ri.gov/" },
  { state: "SC", stateName: "South Carolina", agencyName: "South Carolina Arts Commission", portalUrl: "https://www.southcarolinaarts.com/" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota Arts Council", portalUrl: "https://artscouncil.sd.gov/" },
  { state: "TN", stateName: "Tennessee", agencyName: "Tennessee Arts Commission", portalUrl: "https://tnartscommission.org/" },
  { state: "TX", stateName: "Texas", agencyName: "Texas Commission on the Arts", portalUrl: "https://www.arts.texas.gov/" },
  { state: "UT", stateName: "Utah", agencyName: "Utah Division of Arts & Museums", portalUrl: "https://artsandmuseums.utah.gov/" },
  { state: "VT", stateName: "Vermont", agencyName: "Vermont Arts Council & ACCD Community Grants", portalUrl: "https://www.vermontartscouncil.org/" },
  { state: "VA", stateName: "Virginia", agencyName: "Virginia Commission for the Arts", portalUrl: "https://www.vca.virginia.gov/" },
  { state: "WA", stateName: "Washington", agencyName: "Washington State Arts Commission (ArtsWA)", portalUrl: "https://www.arts.wa.gov/" },
  { state: "WV", stateName: "West Virginia", agencyName: "WV Dept. of Arts, Culture and History", portalUrl: "https://wvculture.org/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Wisconsin Arts Board", portalUrl: "https://artsboard.wisconsin.gov/" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Arts Council", portalUrl: "https://wyoarts.state.wy.us/" },
];

export async function syncStateNonprofitCat11(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const s of STATE_NONPROFIT_PORTALS) {
    fetchedCount += 1;
    const externalId = `cat11-state-nonprofit-${s.state.toLowerCase()}`;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat11:state:${s.state.toLowerCase()}:arts-nonprofit-portal`,
      slug: `${s.stateName.toLowerCase().replace(/\s+/g, "-")}-state-nonprofit-and-arts-grants`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "arts_humanities_science_research",
      tags: ["state-arts-agency", "nonprofit-operating-grant", `state-${s.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: `${s.stateName} State Arts Council & Nonprofit Grants (${s.state})`,
      summary: `Official ${s.stateName} grantmaking agency (${s.agencyName}) administering operating support, arts/culture project grants, and state nonprofit awards.`,
      department: s.agencyName,
      geography: { country: "US", scope: "state", states: [s.state], level: "state" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: `Registered 501(c)(3) nonprofits and cultural organizations in ${s.stateName} (fiscal sponsorship accepted by many state councils).` },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: s.portalUrl,
      officialSourceUrl: s.portalUrl,
      keyFacts: [
        { label: "Source Origin", value: `Official State Gov (${s.state})`, tone: "highlight" },
        { label: "Support Type", value: "Operating & Project Grants", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "arts_humanities_science_research",
        stateCode: s.state,
        fundingSourceOrigin: "state_local_government",
        eligibleOrgStatuses: ["501c3_public_charity", "fiscally_sponsored_project"],
        nteeFocusAreas: ["A"],
        grantTerms: { allowsGeneralOperatingSupport: true },
        complianceRequirements: { requiresSamUei: false, requiresStateCharityRegistration: true },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: candidate,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const check = await checkUrlReachable(s.portalUrl, 7000);
    if (check.outcome === "dead_404") {
      errors.push({
        externalId,
        fieldPath: "officialApplicationUrl",
        reason: `State nonprofit portal returned 404/410: ${s.portalUrl}`,
      });
      continue;
    }

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  // Pull up to 15 live open California state nonprofit grants from California Grants Portal CKAN CSV
  try {
    const csvRes = await fetch(CA_GRANTS_CSV_URL, {
      signal: AbortSignal.timeout(45000),
    });
    if (csvRes.ok) {
      const csvText = await csvRes.text();
      const rows = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        relax_column_count: true,
      }) as Array<Record<string, string>>;

      const activeNonprofit = rows
        .filter(
          (r) =>
            (r.Status ?? "").toLowerCase() === "active" &&
            /nonprofit/i.test(r.ApplicantType ?? "") &&
            (r.GrantURL ?? "").startsWith("http")
        )
        .slice(0, 15);

      for (const r of activeNonprofit) {
        const portalId = scrubJunkString(r.PortalID ?? r.GrantID);
        const title = scrubJunkString(r.Title);
        const rawUrl = scrubJunkString(r.GrantURL);
        if (!portalId || !title || !rawUrl) continue;
        const safeUrl = rawUrl.startsWith("https://")
          ? rawUrl
          : rawUrl.replace(/^http:\/\//, "https://");

        fetchedCount += 1;
        const externalId = `ca-grants-${portalId}`;
        const stage = await checkAndStageRawPayload({
          sourceKey: SOURCE_KEY,
          externalId,
          payload: r,
          mapperVersion: MAPPER_VERSION,
          dryRun,
        });

        if (!stage.shouldProcess) {
          unchangedSkipped += 1;
          continue;
        }

        const closeDt = r.ApplicationDeadline ? new Date(r.ApplicationDeadline) : null;
        const validClose =
          closeDt && !Number.isNaN(closeDt.getTime()) ? closeDt : null;

        const desc =
          sanitizeHtmlToText(r.Purpose || r.Description || title) ?? title;
        const candidate: CanonicalListingInput = {
          canonicalKey: `cat11:ca-grants:${portalId}`,
          slug: `${toSlug(title).slice(0, 75)}-ca-${portalId}`,
          sourceKey: SOURCE_KEY,
          externalId,
          fieldOwnership: "api_authoritative",
          primaryCategory: "11",
          subsection: "federal_state_nonprofit_grants",
          tags: ["ca-grants-portal", "state-grant", "state-ca"],
          entityType: "opportunity",
          sourceClassification: "government",
          title: title.slice(0, 220),
          summary: buildShortSummary(desc, 230) || title.slice(0, 230),
          description: buildShortSummary(desc, 3000),
          department:
            sanitizeHtmlToText(r.AgencyDept ?? "") ?? "State of California Agency",
          geography: { country: "US", scope: "state", states: ["CA"], level: "state" },
          audienceTypes: ["nonprofit"],
          assistanceType: "grant",
          isLoanNotGrant: false,
          benefitAmount: scrubJunkString(r.EstAmounts)
            ? {
                displayText: scrubJunkString(r.EstAmounts)!.slice(0, 120),
                kind: "variable",
              }
            : undefined,
          eligibility: {
            summary:
              buildShortSummary(
                sanitizeHtmlToText(r.ApplicantTypeNotes || r.ApplicantType || "Nonprofits"),
                1150
              ) || "California nonprofits eligible under state grant guidelines.",
          },
          dates: { closeDate: validClose, isOngoing: !validClose },
          status: "open",
          officialApplicationUrl: safeUrl,
          officialSourceUrl: "https://www.grants.ca.gov/",
          keyFacts: [
            { label: "Source Origin", value: "Official State Gov (CA)", tone: "highlight" },
            { label: "Portal ID", value: portalId, tone: "neutral" },
          ],
          categorySpecificData: {
            subsection: "federal_state_nonprofit_grants",
            stateCode: "CA",
            fundingSourceOrigin: "state_local_government",
            eligibleOrgStatuses: ["501c3_public_charity"],
            grantTerms: {
              requiresLetterOfInquiry: /^yes/i.test(r.LOI ?? ""),
              requiresMatchOrCostShare: /^yes/i.test(r.MatchingFunds ?? ""),
            },
            complianceRequirements: { requiresStateCharityRegistration: true },
          },
          mapperVersion: MAPPER_VERSION,
          lastVerifiedAt: new Date(),
        };

        const res = await upsertCanonicalOpportunity(candidate, dryRun);
        if (res.action === "quarantined") errors.push(...res.errors);
        else if (res.action === "inserted") insertedCount += 1;
        else updatedCount += 1;
      }
    }
  } catch {
    // non-fatal CKAN fetch fallback
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
