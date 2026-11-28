import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_childcare_pfl_cat04";

interface StateCcdfSeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_CCDF_PORTALS: StateCcdfSeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "Alabama DHR Child Care Subsidy", portalUrl: "https://dhr.alabama.gov/child-care-services/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska Child Care Assistance Program", portalUrl: "https://health.alaska.gov/dpa/Pages/ccare/" },
  { state: "AZ", stateName: "Arizona", agencyName: "Arizona DES Child Care Assistance", portalUrl: "https://des.az.gov/services/child-and-family/child-care" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Dept. of Education Early Childhood", portalUrl: "https://dese.ade.arkansas.gov/" },
  { state: "CA", stateName: "California", agencyName: "California CDSS Child Care Assistance", portalUrl: "https://www.cdss.ca.gov/inforesources/child-care-and-development" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado CCCAP (Universal Preschool & Subsidies)", portalUrl: "https://cdec.colorado.gov/" },
  { state: "CT", stateName: "Connecticut", agencyName: "Connecticut Care 4 Kids (OEC)", portalUrl: "https://www.ctcare4kids.com/" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Purchase of Care (DHSS)", portalUrl: "https://dhss.delaware.gov/dss/childcare.html" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC OSSE Child Care Subsidy Program", portalUrl: "https://osse.dc.gov/service/child-care-subsidyvoucher-program" },
  { state: "FL", stateName: "Florida", agencyName: "Florida School Readiness & VPK (DEL)", portalUrl: "https://www.fldoe.org/schools/early-learning/" },
  { state: "GA", stateName: "Georgia", agencyName: "Georgia Gateway / CAPS Childcare", portalUrl: "https://gateway.ga.gov/" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii Child Care Connection (DHS)", portalUrl: "https://humanservices.hawaii.gov/bessd/ccch-subsidies/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho Child Care Program (ICCP)", portalUrl: "https://healthandwelfare.idaho.gov/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois Child Care Assistance Program (CCAP)", portalUrl: "https://www.dhs.state.il.us/page.aspx?item=30355" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana On My Way Pre-K & CCDF Vouchers", portalUrl: "https://www.in.gov/fssa/carefinder/" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa Child Care Assistance (CCA)", portalUrl: "https://hhs.iowa.gov/" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas DCF Child Care Assistance", portalUrl: "https://www.dcf.ks.gov/services/ees/Pages/Child_Care/ChildCareAssistance.aspx" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky Child Care Assistance Program (CCAP)", portalUrl: "https://www.chfs.ky.gov/agencies/dcbs/dcc/Pages/ccap.aspx" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana Child Care Assistance Program (CCAP)", portalUrl: "https://www.louisianabelieves.com/early-childhood/child-care-assistance-program" },
  { state: "ME", stateName: "Maine", agencyName: "Maine Child Care Affordability Program", portalUrl: "https://www.maine.gov/dhhs/ocfs/ec/occhs/csub.htm" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Child Care Scholarship Program", portalUrl: "https://earlychildhood.marylandpublicschools.org/child-care-providers/child-care-scholarship-program" },
  { state: "MA", stateName: "Massachusetts", agencyName: "Massachusetts Child Care Financial Assistance (EEC)", portalUrl: "https://www.mass.gov/child-care-financial-assistance" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan Child Development and Care (CDC)", portalUrl: "https://www.michigan.gov/mileap/early-childhood-education/early-learners-and-care/cdc" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota Child Care Assistance Program (CCAP)", portalUrl: "https://mn.gov/dhs/child-care/" },
  { state: "MS", stateName: "Mississippi", agencyName: "Mississippi Child Care Payment Program (CCPP)", portalUrl: "https://www.mdhs.ms.gov/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Child Care Subsidy (DESE)", portalUrl: "https://dese.mo.gov/childhood/child-care-subsidy" },
  { state: "MT", stateName: "Montana", agencyName: "Montana Best Beginnings Child Care Scholarship", portalUrl: "https://dphhs.mt.gov/ecfsd/childcare/bestbeginningsscholarships" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska Child Care Subsidy (DHHS)", portalUrl: "https://dhhs.ne.gov/Pages/Child-Care-Subsidy.aspx" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Child Care Subsidy Program (DWSS)", portalUrl: "https://www.dss.nv.gov/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "New Hampshire Child Care Scholarship", portalUrl: "https://www.dhhs.nh.gov/programs-services/childcare-parenting-childbirth/child-care-scholarship" },
  { state: "NJ", stateName: "New Jersey", agencyName: "New Jersey Child Care Assistance Program", portalUrl: "https://www.childcarenj.gov/" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico Free Child Care Assistance (ECECD)", portalUrl: "https://www.nmececd.org/child-care-assistance/" },
  { state: "NY", stateName: "New York", agencyName: "New York Child Care Assistance Program (CCAP)", portalUrl: "https://ocfs.ny.gov/programs/childcare/ccap/" },
  { state: "NC", stateName: "North Carolina", agencyName: "North Carolina Subsidized Child Care Assistance", portalUrl: "https://ncchildcare.ncdhhs.gov/Services/Financial-Assistance" },
  { state: "ND", stateName: "North Dakota", agencyName: "North Dakota Child Care Assistance Program", portalUrl: "https://www.hhs.nd.gov/applyforhelp/ccap" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio Publicly Funded Child Care (PFCC)", portalUrl: "https://childrenandyouth.ohio.gov/for-families/child-care" },
  { state: "OK", stateName: "Oklahoma", agencyName: "Oklahoma Child Care Subsidy (OKDHS)", portalUrl: "https://oklahoma.gov/okdhs/services/child-care-services.html" },
  { state: "OR", stateName: "Oregon", agencyName: "Oregon Employment Related Day Care (ERDC)", portalUrl: "https://www.oregon.gov/delc/programs/pages/erdc.aspx" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "Pennsylvania Child Care Works (COMPASS)", portalUrl: "https://www.compass.dhs.pa.gov/" },
  { state: "RI", stateName: "Rhode Island", agencyName: "Rhode Island Child Care Assistance Program (CCAP)", portalUrl: "https://dhs.ri.gov/programs-and-services/child-care/child-care-assistance-program-ccap-parents" },
  { state: "SC", stateName: "South Carolina", agencyName: "SC Voucher Child Care Scholarships", portalUrl: "https://www.scchildcare.org/parents/sc-voucher/" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota Child Care Assistance", portalUrl: "https://dss.sd.gov/childcare/childcareassistance/" },
  { state: "TN", stateName: "Tennessee", agencyName: "Tennessee Child Care Payment Assistance", portalUrl: "https://www.tn.gov/humanservices/for-families/child-care-services/child-care-payment-assistance.html" },
  { state: "TX", stateName: "Texas", agencyName: "Texas Child Care Services (TWC)", portalUrl: "https://www.twc.texas.gov/services/child-care" },
  { state: "UT", stateName: "Utah", agencyName: "Utah Child Care Assistance (DWS)", portalUrl: "https://jobs.utah.gov/customereducation/services/childcare/" },
  { state: "VT", stateName: "Vermont", agencyName: "Vermont Child Care Financial Assistance Program", portalUrl: "https://dcf.vermont.gov/benefits/ccfap" },
  { state: "VA", stateName: "Virginia", agencyName: "Virginia Child Care Subsidy Program", portalUrl: "https://www.childcare.virginia.gov/families/paying-for-child-care" },
  { state: "WA", stateName: "Washington", agencyName: "Washington Working Connections Child Care", portalUrl: "https://www.dcyf.wa.gov/services/earlylearning-childcare/getting-help/wccc" },
  { state: "WV", stateName: "West Virginia", agencyName: "West Virginia Child Care Financial Assistance", portalUrl: "https://dohs.wv.gov/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Wisconsin Shares Child Care Subsidy", portalUrl: "https://dcf.wisconsin.gov/wishares" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Child Care Subsidy Program (DFS)", portalUrl: "https://dfs.wyo.gov/assistance-programs/child-care-assistance/" },
];

interface StatePflSeed {
  state: string;
  stateName: string;
  agencyName: string;
  programTitle: string;
  summary: string;
  benefitText: string;
  maxWeeks: number;
  status: "ongoing" | "upcoming";
  portalUrl: string;
}

const STATE_PFML_PORTALS: StatePflSeed[] = [
  { state: "CA", stateName: "California", agencyName: "California EDD", programTitle: "California Paid Family Leave (PFL) & Disability (SDI)", summary: "Up to 8 weeks of PFL bonding/caregiving benefits (70%–90% wage replacement starting 2025/2026) plus pregnancy SDI.", benefitText: "70%–90% Wage Replacement (8 Weeks PFL)", maxWeeks: 8, status: "ongoing", portalUrl: "https://edd.ca.gov/en/disability/paid-family-leave/" },
  { state: "NY", stateName: "New York", agencyName: "New York State Paid Family Leave", programTitle: "New York Paid Family Leave (PFL)", summary: "Job-protected paid bonding, family care, or military leave for eligible NY employees at 67% of average weekly wage up to 12 weeks.", benefitText: "67% Wage Replacement · 12 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://paidfamilyleave.ny.gov/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "NJ Dept. of Labor (FLI / TDI)", programTitle: "New Jersey Family Leave Insurance (FLI)", summary: "85% average weekly wage replacement up to 12 weeks for newborn/adoption bonding and caregiving, plus TDI pregnancy leave.", benefitText: "85% Wage Replacement · 12 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://www.nj.gov/labor/myleavebenefits/worker/fli/" },
  { state: "WA", stateName: "Washington", agencyName: "Washington ESD Paid Leave", programTitle: "Washington Paid Family & Medical Leave (PFML)", summary: "Up to 12–16 weeks of partial wage replacement (up to 90%) for parental bonding and medical recovery.", benefitText: "Up to 90% Wage Replacement · 12–16 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://paidleave.wa.gov/" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC DOES Office of Paid Family Leave", programTitle: "DC Paid Family Leave (PFL)", summary: "Up to 12 weeks paid parental, family, or medical leave for private-sector DC workers.", benefitText: "Up to 90% Wage Replacement · 12 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://dcpaidfamilyleave.dc.gov/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "Massachusetts DFML", programTitle: "Massachusetts Paid Family and Medical Leave (PFML)", summary: "Up to 12 weeks paid family bonding leave (or up to 26 weeks combined medical + bonding).", benefitText: "Up to 80% Wage Replacement · 12–26 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://www.mass.gov/orgs/department-of-family-and-medical-leave" },
  { state: "CT", stateName: "Connecticut", agencyName: "CT Paid Leave Authority", programTitle: "Connecticut Paid Family & Medical Leave", summary: "Up to 12 weeks paid leave (up to 95% of minimum-wage multiple) for bonding, pregnancy, and family care.", benefitText: "Up to 95% Wage Tier · 12 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://www.ctpaidleave.org/" },
  { state: "OR", stateName: "Oregon", agencyName: "Oregon Employment Dept.", programTitle: "Paid Leave Oregon", summary: "Up to 12 weeks paid parental, family, or medical leave (up to 100% wage replacement for lower-wage workers).", benefitText: "Up to 100% Lower-Wage · 12 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://paidleave.oregon.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado FAMLI Division", programTitle: "Colorado Paid Family & Medical Leave (FAMLI)", summary: "Up to 12 weeks paid bonding/caregiving leave (plus 4 weeks pregnancy/childbirth complications) up to 90% wage replacement.", benefitText: "Up to 90% Wage Replacement · 12 Weeks", maxWeeks: 12, status: "ongoing", portalUrl: "https://famli.colorado.gov/" },
  { state: "RI", stateName: "Rhode Island", agencyName: "RI Dept. of Labor & Training", programTitle: "Rhode Island Temporary Caregiver Insurance (TCI)", summary: "Paid family bonding & caregiving benefits alongside Temporary Disability Insurance (TDI).", benefitText: "Paid Bonding Leave (7–8 Weeks)", maxWeeks: 8, status: "ongoing", portalUrl: "https://dlt.ri.gov/individuals/temporary-disability-caregiver-insurance" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Dept. of Labor", programTitle: "Delaware Paid Family and Medical Leave (2026 Benefits Live)", summary: "Statewide paid parental, family caregiving, and medical leave benefits launched January 2026 (up to 12 weeks parental leave at 80% wage replacement).", benefitText: "80% Wage Replacement · 12 Weeks (2026 Live)", maxWeeks: 12, status: "ongoing", portalUrl: "https://labor.delaware.gov/divisions/paid-leave/" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota DEED Paid Leave", programTitle: "Minnesota Paid Family & Medical Leave (2026 Benefits Live)", summary: "Paid parental, family, and medical leave benefits launched January 1, 2026 (up to 12 weeks family + 12 weeks medical, 20 weeks annual cap).", benefitText: "Up to 90% Lower-Wage · 12–20 Weeks (2026 Live)", maxWeeks: 12, status: "ongoing", portalUrl: "https://mn.gov/deed/paidleave/" },
  { state: "ME", stateName: "Maine", agencyName: "Maine Dept. of Labor PFML", programTitle: "Maine Paid Family and Medical Leave (2026 Benefits Live)", summary: "Up to 12 weeks paid parental, caregiving, and medical leave with benefits beginning May 2026.", benefitText: "Up to 90% Lower-Wage · 12 Weeks (May 2026)", maxWeeks: 12, status: "ongoing", portalUrl: "https://www.maine.gov/paidleave/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Dept. of Labor FAMLI", programTitle: "Maryland Time to Care Act (FAMLI — Enacted)", summary: "Enacted statewide paid family & medical leave insurance (up to 12 weeks; phased benefit rollout scheduled after contribution launch).", benefitText: "Up to 90% Lower-Wage · 12 Weeks (Enacted)", maxWeeks: 12, status: "upcoming", portalUrl: "https://paidleave.maryland.gov/" },
];

export async function syncStateChildcarePflCat04(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const allUrls = [
    ...STATE_CCDF_PORTALS.map((s) => ({ key: `ccdf-${s.state}`, url: s.portalUrl })),
    ...STATE_PFML_PORTALS.map((s) => ({ key: `pfml-${s.state}`, url: s.portalUrl })),
  ];

  const deadKeys = new Set<string>();
  if (dryRun) {
    const CHUNK = 10;
    for (let i = 0; i < allUrls.length; i += CHUNK) {
      const slice = allUrls.slice(i, i + CHUNK);
      const res = await Promise.all(slice.map((item) => checkUrlReachable(item.url, 6000)));
      slice.forEach((item, idx) => {
        if (res[idx].outcome === "dead_404") {
          deadKeys.add(item.key);
          errors.push({
            externalId: item.key,
            fieldPath: "officialApplicationUrl",
            reason: `Dead URL (${res[idx].httpStatus}) for ${item.url}`,
          });
        }
      });
    }
  }

  for (const seed of STATE_CCDF_PORTALS) {
    const externalId = `ccdf-${seed.state}`;
    if (deadKeys.has(externalId)) continue;

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: seed,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat04:state:${seed.state}:ccdf`,
      slug: `${seed.state.toLowerCase()}-childcare-subsidy-ccdf`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "04",
      subsection: "childcare_subsidies_ccdf",
      tags: ["CCDF Subsidy", "Childcare", seed.state],
      entityType: "programme",
      sourceClassification: "government",
      title: `${seed.stateName} Child Care Subsidy (${seed.agencyName})`,
      summary: `Official ${seed.stateName} portal to apply for CCDF childcare vouchers, sliding-scale daycare subsidies, and state early learning assistance.`,
      department: seed.agencyName,
      geography: { country: "US", scope: "state", states: [seed.state], level: "state" },
      audienceTypes: ["family", "individual", "student"],
      assistanceType: "voucher",
      isLoanNotGrant: false,
      benefitAmount: { displayText: "State Childcare Voucher / Copay Subsidy", kind: "variable" },
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: seed.portalUrl,
      officialSourceUrl: seed.portalUrl,
      keyFacts: [{ label: "Jurisdiction", value: seed.stateName }],
      categorySpecificData: { familyBenefitType: "childcare_voucher_or_subsidy" },
      mapperVersion: MAPPER_VERSION,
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

  for (const pfml of STATE_PFML_PORTALS) {
    const externalId = `pfml-${pfml.state}`;
    if (deadKeys.has(externalId)) continue;

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: pfml,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat04:state:${pfml.state}:pfml`,
      slug: `${pfml.state.toLowerCase()}-paid-family-leave-pfml`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "04",
      subsection: "parental_maternity_paternity_leave",
      tags: ["Paid Family Leave", "PFML", pfml.state],
      entityType: "programme",
      sourceClassification: "government",
      title: pfml.programTitle,
      summary: pfml.summary,
      department: pfml.agencyName,
      geography: { country: "US", scope: "state", states: [pfml.state], level: "state" },
      audienceTypes: ["family", "individual"],
      assistanceType: "cash",
      isLoanNotGrant: false,
      benefitAmount: { displayText: pfml.benefitText, kind: "percentage" },
      dates: { isOngoing: pfml.status === "ongoing" },
      status: pfml.status,
      officialApplicationUrl: pfml.portalUrl,
      officialSourceUrl: pfml.portalUrl,
      keyFacts: [
        { label: "Max Bonding Leave", value: `${pfml.maxWeeks} Weeks` },
        { label: "Jurisdiction", value: pfml.stateName },
      ],
      categorySpecificData: {
        familyBenefitType: "paid_family_medical_leave",
        paidLeaveTerms: {
          wageReplacementPercent: pfml.benefitText,
          maxDurationWeeks: pfml.maxWeeks,
          jobProtected: true,
        },
      },
      mapperVersion: MAPPER_VERSION,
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
    fetchedCount: allUrls.length,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
