import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_legal_aid_cat09";

interface StateLegalPortalSeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_LEGAL_PORTALS: StateLegalPortalSeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "Legal Services Alabama (LSC Civil Legal Aid)", portalUrl: "https://legalservicesalabama.org/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska Court System Family & Civil Self-Help", portalUrl: "https://courts.alaska.gov/" },
  { state: "AZ", stateName: "Arizona", agencyName: "AZLawHelp & Arizona Court Self-Service", portalUrl: "https://www.azcourts.gov/" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Access to Justice & Legal Aid", portalUrl: "https://arkansasjustice.org/" },
  { state: "CA", stateName: "California", agencyName: "California Courts Self-Help & LawHelpCA", portalUrl: "https://selfhelp.courts.ca.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado Judicial Branch Self-Help & Legal Aid", portalUrl: "https://www.coloradojudicial.gov/" },
  { state: "CT", stateName: "Connecticut", agencyName: "CTLawHelp & Eviction Right to Counsel", portalUrl: "https://ctlawhelp.org/" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Courts & Legal Help Link", portalUrl: "https://courts.delaware.gov/" },
  { state: "DC", stateName: "District of Columbia", agencyName: "LawHelp.org/DC & DC Courts Self-Help", portalUrl: "https://www.dccourts.gov/" },
  { state: "FL", stateName: "Florida", agencyName: "Florida Courts Self-Help & FloridaLawHelp", portalUrl: "https://www.flcourts.gov/" },
  { state: "GA", stateName: "Georgia", agencyName: "GeorgiaLegalAid.org & Supreme Court ATJ", portalUrl: "https://www.georgialegalaid.org/" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii State Judiciary Self-Help & Legal Aid", portalUrl: "https://www.courts.state.hi.us/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho Legal Aid Services & Court Assistance", portalUrl: "https://www.idaholegalaid.org/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois Legal Aid Online (ILAO) & Courts", portalUrl: "https://www.illinoislegalaid.org/" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana Legal Help & Coalition for Court Access", portalUrl: "https://indianalegalhelp.org/" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa Legal Aid & Iowa Judicial Branch Self-Help", portalUrl: "https://www.iowalegalaid.org/" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas Legal Services & Judicial Self-Help", portalUrl: "https://www.kansaslegalservices.org/" },
  { state: "KY", stateName: "Kentucky", agencyName: "KYJustice.org & Kentucky Access to Justice", portalUrl: "https://kyjustice.org/" },
  { state: "LA", stateName: "Louisiana", agencyName: "LouisianaLawHelp & State Bar ATJ Commission", portalUrl: "https://louisianalawhelp.org/" },
  { state: "ME", stateName: "Maine", agencyName: "Pine Tree Legal Assistance & Maine Courts", portalUrl: "https://www.ptla.org/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Courts Self-Help & Eviction RTC", portalUrl: "https://www.mdcourts.gov/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "MassLegalHelp & Massachusetts Court Service Centers", portalUrl: "https://www.masslegalhelp.org/" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan Legal Help (State Bar & Courts)", portalUrl: "https://michiganlegalhelp.org/" },
  { state: "MN", stateName: "Minnesota", agencyName: "LawHelpMN & Minnesota Courts Self-Help", portalUrl: "https://www.lawhelpmn.org/" },
  { state: "MS", stateName: "Mississippi", agencyName: "MSLegalServices & Mississippi Access to Justice", portalUrl: "https://www.msatjc.org/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Courts & Legal Services Portal", portalUrl: "https://www.courts.mo.gov/" },
  { state: "MT", stateName: "Montana", agencyName: "MontanaLawHelp & Montana Legal Services Assoc.", portalUrl: "https://www.montanalawhelp.org/" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska Legal Aid & Judicial Self-Help", portalUrl: "https://www.legalaidofnebraska.org/" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Supreme Court Access to Justice & LACSN", portalUrl: "https://nvcourts.gov/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "NH Legal Aid (NHLA & 603 Legal Aid)", portalUrl: "https://www.nhlegalaid.org/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "LSNJLAW & New Jersey Courts Ombudsman", portalUrl: "https://www.lsnjlaw.org/" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico Legal Aid & Courts Self-Help", portalUrl: "https://www.newmexicolegalaid.org/" },
  { state: "NY", stateName: "New York", agencyName: "LawHelpNY & NY Courts Access to Justice", portalUrl: "https://www.lawhelpny.org/" },
  { state: "NC", stateName: "North Carolina", agencyName: "LawHelpNC & Legal Aid of North Carolina", portalUrl: "https://www.lawhelpnc.org/" },
  { state: "ND", stateName: "North Dakota", agencyName: "Legal Services of North Dakota & Courts", portalUrl: "https://www.legalassist.org/" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio Legal Help (Courts & OLAF Legal Aid)", portalUrl: "https://www.ohiolegalhelp.org/" },
  { state: "OK", stateName: "Oklahoma", agencyName: "OKLaw.org & Legal Aid Services of Oklahoma", portalUrl: "https://oklaw.org/" },
  { state: "OR", stateName: "Oregon", agencyName: "OregonLawHelp & Oregon Judicial Self-Help", portalUrl: "https://oregonlawhelp.org/" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "PALawHelp & Pennsylvania Legal Aid Network", portalUrl: "https://www.palawhelp.org/" },
  { state: "RI", stateName: "Rhode Island", agencyName: "RI Legal Services & Rhode Island Judiciary Help", portalUrl: "https://www.helprilaw.org/" },
  { state: "SC", stateName: "South Carolina", agencyName: "SC Appleseed / South Carolina Legal Services", portalUrl: "https://www.lawhelp.org/sc" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota Unified Judicial System & Legal Aid", portalUrl: "https://ujs.sd.gov/" },
  { state: "TN", stateName: "Tennessee", agencyName: "HELP4TN & Tennessee Alliance for Legal Services", portalUrl: "https://www.help4tn.org/" },
  { state: "TX", stateName: "Texas", agencyName: "TexasLawHelp.org & Texas Access to Justice", portalUrl: "https://texaslawhelp.org/" },
  { state: "UT", stateName: "Utah", agencyName: "Utah State Courts Self-Help & Utah Legal Services", portalUrl: "https://www.utcourts.gov/" },
  { state: "VT", stateName: "Vermont", agencyName: "VTLawHelp & Vermont Legal Aid", portalUrl: "https://vtlawhelp.org/" },
  { state: "VA", stateName: "Virginia", agencyName: "VALegalAid.org & Virginia Judicial System", portalUrl: "https://www.valegalaid.org/" },
  { state: "WA", stateName: "Washington", agencyName: "WashingtonLawHelp & Statewide Eviction Counsel", portalUrl: "https://www.washingtonlawhelp.org/" },
  { state: "WV", stateName: "West Virginia", agencyName: "Legal Aid of West Virginia & WV Courts", portalUrl: "https://legalaidwv.org/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Wisconsin Courts Self-Help & Legal Action WI", portalUrl: "https://www.wicourts.gov/" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Center for Legal Aid & Equal Justice WY", portalUrl: "https://www.wyomingbar.org/" },
];

interface RtcFlagshipSeed {
  state: string;
  stateName: string;
  cityOrScope: string;
  title: string;
  agency: string;
  summary: string;
  portalUrl: string;
}

const FLAGSHIP_RTC_AND_STATE_LEGAL: RtcFlagshipSeed[] = [
  {
    state: "NY",
    stateName: "New York",
    cityOrScope: "New York City",
    title: "NYC Universal Access to Counsel (Eviction Right to Counsel)",
    agency: "NYC Office of Civil Justice (OCJ / DSS)",
    summary:
      "Guarantees free housing-court legal representation for income-eligible NYC residential tenants (up to 200% FPL) facing eviction proceedings in Housing Court or NYCHA.",
    portalUrl: "https://www.nyc.gov/site/hra/help/legal-assistance.page",
  },
  {
    state: "CT",
    stateName: "Connecticut",
    cityOrScope: "Statewide",
    title: "Connecticut Statewide Right to Counsel in Evictions",
    agency: "Connecticut Judicial Branch / CT Bar Foundation",
    summary:
      "State-funded free legal representation for eligible tenants in priority ZIP codes facing eviction proceedings or subsidized-housing termination.",
    portalUrl: "https://evictionhelpct.org/",
  },
  {
    state: "WA",
    stateName: "Washington",
    cityOrScope: "Statewide",
    title: "Washington State Appointed Eviction Defense Counsel (SB 5160)",
    agency: "WA Office of Civil Legal Aid (OCLA)",
    summary:
      "First-in-the-nation statewide statutory right to appointed counsel for indigent residential tenants in unlawful detainer (eviction) cases across Washington counties.",
    portalUrl: "https://ocla.wa.gov/",
  },
  {
    state: "MD",
    stateName: "Maryland",
    cityOrScope: "Statewide",
    title: "Maryland Access to Counsel in Evictions (MLSC)",
    agency: "Maryland Legal Services Corporation (MLSC)",
    summary:
      "Provides free legal representation and housing-court day-of-court counsel for Maryland tenants at or below 50% median income facing eviction.",
    portalUrl: "https://www.mlsc.org/",
  },
  {
    state: "PA",
    stateName: "Pennsylvania",
    cityOrScope: "Philadelphia",
    title: "Philadelphia Eviction Prevention Project (Right to Counsel)",
    agency: "City of Philadelphia / Community Legal Services",
    summary:
      "Free full legal representation and court navigation for income-eligible Philadelphia tenants (≤ 200% FPL) facing eviction, paired with city rental-diversion mediation.",
    portalUrl: "https://phillytenant.org/",
  },
  {
    state: "CA",
    stateName: "California",
    cityOrScope: "Statewide",
    title: "California Sargent Shriver Civil Counsel Act (Eviction, Custody & DV)",
    agency: "Judicial Council of California",
    summary:
      "Pilot court-based civil right-to-counsel projects delivering free attorneys to low-income Californians (≤ 200% FPL) in eviction, domestic violence, child custody, and guardianship cases.",
    portalUrl: "https://selfhelp.courts.ca.gov/eviction-tenant",
  },
];

export async function syncStateLegalAidCat09(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const s of STATE_LEGAL_PORTALS) {
    fetchedCount += 1;
    const externalId = `cat09-state-portal-${s.state.toLowerCase()}`;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat09:state:${s.state.toLowerCase()}:legal-aid-portal`,
      slug: `${s.stateName.toLowerCase().replace(/\s+/g, "-")}-free-civil-legal-aid-portal`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "09",
      subsection: "free_civil_legal_aid_lsc",
      tags: ["state-legal-aid", "court-self-help", "lawhelp", `state-${s.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: `${s.stateName} Free Legal Aid, LawHelp & Court Self-Help (${s.state})`,
      summary: `Official ${s.stateName} access-to-justice & pro se court resource (${s.agencyName}) connecting residents to LSC civil legal aid, eviction guides, and county self-help forms.`,
      department: s.agencyName,
      geography: { country: "US", scope: "state", states: [s.state], level: "state" },
      audienceTypes: ["individual", "family", "senior"],
      assistanceType: "legal_aid",
      eligibility: {
        summary: `Pro se court guides open to all ${s.stateName} residents; full free attorney representation follows local LSC/IOLTA income limits (typically 125%–200% FPL).`,
      },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: s.portalUrl,
      officialSourceUrl: s.portalUrl,
      keyFacts: [
        { label: "Jurisdiction", value: `${s.stateName} (${s.state})`, tone: "highlight" },
        { label: "Access", value: "Statewide LawHelp & Pro Se Forms", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "free_civil_legal_aid_lsc",
        stateCode: s.state,
        serviceFormat: "court_self_help_pro_se",
        legalPracticeAreas: [
          "eviction_tenant_defense",
          "family_custody_divorce",
          "consumer_debt_scams",
        ],
        costToClient: "free",
        maxFplPercent: 200,
        intakeStatus: "accepting_cases",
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
        reason: `State legal portal URL returned 404/410: ${s.portalUrl}`,
      });
      continue;
    }

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  for (const r of FLAGSHIP_RTC_AND_STATE_LEGAL) {
    fetchedCount += 1;
    const externalId = `cat09-rtc-${r.state.toLowerCase()}`;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat09:state:${r.state.toLowerCase()}:right-to-counsel`,
      slug: `${r.stateName.toLowerCase().replace(/\s+/g, "-")}-eviction-right-to-counsel`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "09",
      subsection: "eviction_housing_legal_support",
      tags: ["right-to-counsel", "eviction-defense", `state-${r.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: r.title,
      summary: r.summary,
      department: r.agency,
      geography: {
        country: "US",
        scope: r.cityOrScope === "Statewide" ? "state" : "city",
        states: [r.state],
        cities: r.cityOrScope === "Statewide" ? undefined : [r.cityOrScope],
        level: r.cityOrScope === "Statewide" ? "state" : "city",
      },
      audienceTypes: ["individual", "family", "senior"],
      assistanceType: "legal_aid",
      eligibility: {
        summary: `Available to eligible ${r.cityOrScope} (${r.stateName}) residential tenants facing eviction; contact intake upon receiving an eviction notice or summons.`,
      },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: r.portalUrl,
      officialSourceUrl: r.portalUrl,
      keyFacts: [
        { label: "Jurisdiction", value: `${r.cityOrScope}, ${r.state}`, tone: "highlight" },
        { label: "Right to Counsel", value: "Enacted Free Defense", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "eviction_housing_legal_support",
        stateCode: r.state,
        serviceFormat: "full_legal_representation",
        legalPracticeAreas: ["eviction_tenant_defense"],
        costToClient: "free",
        maxFplPercent: 200,
        intakeStatus: "walk_in_court_desk",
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

    const check = await checkUrlReachable(r.portalUrl, 7000);
    if (check.outcome === "dead_404") {
      errors.push({
        externalId,
        fieldPath: "officialApplicationUrl",
        reason: `RTC portal URL returned 404/410: ${r.portalUrl}`,
      });
      continue;
    }

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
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
