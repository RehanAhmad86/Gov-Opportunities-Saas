import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_energy_utility_cat05";

interface StateEnergySeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_ENERGY_PORTALS: StateEnergySeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "Alabama ADECA Energy Division (WAP & Energy Programs)", portalUrl: "https://adeca.alabama.gov/energy/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska Housing Finance Corp. Weatherization & Energy", portalUrl: "https://www.ahfc.us/efficiency/energy-programs/weatherization" },
  { state: "AZ", stateName: "Arizona", agencyName: "Arizona Governor's Office of Resiliency Energy Rebates", portalUrl: "https://resiliency.az.gov/" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Energy & Environment Energy Office", portalUrl: "https://www.adeq.state.ar.us/energy/" },
  { state: "CA", stateName: "California", agencyName: "California Energy Commission Home Energy Rebates & CSD", portalUrl: "https://www.energy.ca.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado Energy Office (HEAR / HOMES & Weatherization)", portalUrl: "https://energyoffice.colorado.gov/" },
  { state: "CT", stateName: "Connecticut", agencyName: "Energize Connecticut & DEEP Energy Assistance", portalUrl: "https://energizect.com/" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware DNREC Energize Delaware & Weatherization", portalUrl: "https://dnrec.delaware.gov/climate-coastal-energy/sustainable-communities/" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC DOEE Home Energy, LIHEAP & Solar for All", portalUrl: "https://doee.dc.gov/" },
  { state: "FL", stateName: "Florida", agencyName: "Florida Commerce Weatherization & LIHEAP Assistance", portalUrl: "https://www.floridajobs.org/community-planning-and-development/community-services/weatherization-assistance-program" },
  { state: "GA", stateName: "Georgia", agencyName: "Georgia GEFA Energy Efficiency & HOMES/HEAR Rebates", portalUrl: "https://gefa.georgia.gov/energy-resources" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii State Energy Office & Hawaii Energy Rebates", portalUrl: "https://energy.hawaii.gov/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho Governor's Office of Energy & Mineral Resources", portalUrl: "https://oemr.idaho.gov/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois DCEO Weatherization (IHWAP) & LIHEAP", portalUrl: "https://dceo.illinois.gov/communityservices/homeweatherization.html" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana IHCDA Energy Assistance & Weatherization", portalUrl: "https://www.in.gov/ihcda/homeowners-and-renters/low-income-home-energy-assistance-program-liheap/" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa HHS Weatherization & LIHEAP Heating Aid", portalUrl: "https://hhs.iowa.gov/" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas Housing Resources Corp. Weatherization (KHRC)", portalUrl: "https://kshousingcorp.org/weatherization-assistance/" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky Office of Energy Policy (Energy Rebates)", portalUrl: "https://eec.ky.gov/Energy/Pages/default.aspx" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana Housing Corp. LIHEAP & Weatherization", portalUrl: "https://www.lhc.la.gov/energy-assistance" },
  { state: "ME", stateName: "Maine", agencyName: "Efficiency Maine Heat Pump, Insulation & Solar Rebates", portalUrl: "https://www.efficiencymaine.com/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Energy Administration (MEA) Residential Grants", portalUrl: "https://energy.maryland.gov/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "Mass Save Heat Pump & Whole-Home Energy Rebates", portalUrl: "https://www.masssave.com/" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan EGLE Energy Efficiency & MiHER Rebates", portalUrl: "https://www.michigan.gov/egle/about/organization/materials-management/energy" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota Dept. of Commerce Energy Assistance (EAP) & WAP", portalUrl: "https://mn.gov/commerce/energy/consumer/energy-programs/" },
  { state: "MS", stateName: "Mississippi", agencyName: "Mississippi MDHS LIHEAP & Weatherization Assistance", portalUrl: "https://www.mdhs.ms.gov/community-services/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri DNR Division of Energy & DSS LIHEAP", portalUrl: "https://dnr.mo.gov/energy" },
  { state: "MT", stateName: "Montana", agencyName: "Montana DEQ Energy Rebates & DPHHS LIEAP/WAP", portalUrl: "https://deq.mt.gov/energy/" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska DEE Energy & Weatherization Programs", portalUrl: "https://dee.nebraska.gov/" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Governor's Office of Energy Residential Programs", portalUrl: "https://energy.nv.gov/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "NH Saves Utility Rebates & DOE Weatherization", portalUrl: "https://nhsaves.com/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "NJ Clean Energy Program & Comfort Partners", portalUrl: "https://njcleanenergy.com/" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico EMNRD Energy Rebates & Solar Credits", portalUrl: "https://www.emnrd.nm.gov/ecmd/" },
  { state: "NY", stateName: "New York", agencyName: "NYSERDA Home Energy, EmPower+ & Solar Incentives", portalUrl: "https://www.nyserda.ny.gov/" },
  { state: "NC", stateName: "North Carolina", agencyName: "North Carolina DEQ Energy Saver NC (HOMES & HEAR)", portalUrl: "https://www.energysavernc.org/" },
  { state: "ND", stateName: "North Dakota", agencyName: "North Dakota HHS LIHEAP & Weatherization", portalUrl: "https://www.hhs.nd.gov/applyforhelp/liheap" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio PIPP Plus, HEAP & Home Weatherization (HWAP)", portalUrl: "https://development.ohio.gov/individual/energy-assistance" },
  { state: "OK", stateName: "Oklahoma", agencyName: "Oklahoma Dept. of Commerce Weatherization & Energy", portalUrl: "https://www.okcommerce.gov/community-development/weatherization/" },
  { state: "OR", stateName: "Oregon", agencyName: "Oregon Dept. of Energy Heat Pump & Solar Rebates", portalUrl: "https://www.oregon.gov/energy/Incentives/Pages/default.aspx" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "Pennsylvania DHS LIHEAP & DCED Weatherization", portalUrl: "https://www.pa.gov/agencies/dhs/resources/liheap.html" },
  { state: "RI", stateName: "Rhode Island", agencyName: "Rhode Island Office of Energy Resources Residential Rebates", portalUrl: "https://energy.ri.gov/" },
  { state: "SC", stateName: "South Carolina", agencyName: "South Carolina Energy Office & OEO Weatherization", portalUrl: "https://energy.sc.gov/" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota DSS Energy & Weatherization Assistance", portalUrl: "https://dss.sd.gov/economicassistance/energyassistance/" },
  { state: "TN", stateName: "Tennessee", agencyName: "Tennessee THDA LIHEAP & Weatherization Programs", portalUrl: "https://thda.org/help-for-homeowners/low-income-home-energy-assistance-program-liheap" },
  { state: "TX", stateName: "Texas", agencyName: "Texas TDHCA Comprehensive Energy Assistance (CEAP) & WAP", portalUrl: "https://www.tdhca.texas.gov/comprehensive-energy-assistance-program-ceap" },
  { state: "UT", stateName: "Utah", agencyName: "Utah Office of Energy Development & HEAT Program", portalUrl: "https://energy.utah.gov/" },
  { state: "VT", stateName: "Vermont", agencyName: "Efficiency Vermont Heat Pump & Weatherization Rebates", portalUrl: "https://www.efficiencyvermont.com/" },
  { state: "VA", stateName: "Virginia", agencyName: "Virginia Energy Home Rebates & DHCD Weatherization", portalUrl: "https://www.energy.virginia.gov/" },
  { state: "WA", stateName: "Washington", agencyName: "Washington Commerce Home Electrification & WAP", portalUrl: "https://www.commerce.wa.gov/growing-the-economy/energy/" },
  { state: "WV", stateName: "West Virginia", agencyName: "West Virginia Energy Office & LIHEAP/Weatherization", portalUrl: "https://energywv.org/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Focus on Energy Wisconsin & Home Energy Plus (WHEAP)", portalUrl: "https://focusonenergy.com/" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming DFS LIEAP & Weatherization Assistance", portalUrl: "https://dfs.wyo.gov/assistance-programs/home-utilities-energy-assistance/" },
];

interface FlagshipStateProgramme {
  state: string;
  stateName: string;
  subsection: string;
  agencyName: string;
  title: string;
  summary: string;
  benefitText: string;
  maxAmount?: number;
  assistanceType: "rebate" | "free_service" | "tax_credit" | "cash";
  mechanism: "monthly_rate_discount" | "free_home_retrofit_service" | "point_of_sale_rebate" | "tax_credit" | "bill_payment_assistance";
  portalUrl: string;
  rentersEligible: boolean;
}

const FLAGSHIP_STATE_PROGRAMMES: FlagshipStateProgramme[] = [
  {
    state: "CA",
    stateName: "California",
    subsection: "electricity_gas_water_telecom_bill_assistance",
    agencyName: "California Public Utilities Commission (CPUC)",
    title: "California CARE & FERA Monthly Electric / Gas Bill Discounts (30–35% Off)",
    summary: "Ongoing 30%–35% monthly electric discount and 20% natural gas discount across PG&E, SCE, SDG&E, and SoCalGas for households at <=200% FPL (CARE) or 200%–250% FPL (FERA).",
    benefitText: "30%–35% off electric bills (CARE) | 18% off (FERA)",
    assistanceType: "rebate",
    mechanism: "monthly_rate_discount",
    portalUrl: "https://www.cpuc.ca.gov/industries-and-topics/electrical-energy/electric-costs/care-fera-program",
    rentersEligible: true,
  },
  {
    state: "CA",
    stateName: "California",
    subsection: "energy_efficiency_heat_pump_appliance_rebates",
    agencyName: "TECH Clean California / CEC HEEHRA",
    title: "TECH Clean California & HEEHRA Heat Pump Incentives",
    summary: "State contractor-delivered rebates for heat pump HVAC and heat pump water heaters, stacking California HEEHRA (<80%–150% AMI) point-of-sale incentives with utility rebates.",
    benefitText: "Up to $8,000+ stacked heat pump incentives",
    maxAmount: 8000,
    assistanceType: "rebate",
    mechanism: "point_of_sale_rebate",
    portalUrl: "https://techcleanca.com/",
    rentersEligible: true,
  },
  {
    state: "NY",
    stateName: "New York",
    subsection: "weatherization_insulation_wap",
    agencyName: "NYSERDA",
    title: "New York EmPower+ Free Home Energy Upgrades (Up to $10,000)",
    summary: "Provides no-cost home insulation, air sealing, and heat-pump upgrades up to $10,000 for New York households below 60% State Median Income (owners and eligible renters).",
    benefitText: "Up to $10,000 at $0 cost (<60% SMI) | 50% (<80% AMI)",
    maxAmount: 10000,
    assistanceType: "free_service",
    mechanism: "free_home_retrofit_service",
    portalUrl: "https://www.nyserda.ny.gov/All-Programs/EmPower-New-York-Program",
    rentersEligible: true,
  },
  {
    state: "NY",
    stateName: "New York",
    subsection: "solar_incentives_tax_credits",
    agencyName: "NY Department of Taxation & Finance / NYSERDA",
    title: "New York State Solar Energy System Equipment Tax Credit (25% / Up to $5,000)",
    summary: "Active 25% New York State personal income tax credit (capped at $5,000) for residential solar energy systems — continues independently of the expired federal 25D credit.",
    benefitText: "25% NY state tax credit up to $5,000",
    maxAmount: 5000,
    assistanceType: "tax_credit",
    mechanism: "tax_credit",
    portalUrl: "https://www.nyserda.ny.gov/All-Programs/NY-Sun",
    rentersEligible: false,
  },
  {
    state: "MA",
    stateName: "Massachusetts",
    subsection: "energy_efficiency_heat_pump_appliance_rebates",
    agencyName: "Mass Save",
    title: "Mass Save Whole-Home Heat Pump & Weatherization Rebates (Up to $10,000+)",
    summary: "Statewide rebates covering 75%–100% of approved home insulation and up to $10,000 (higher for income-eligible homes) for air-source or ground-source heat pumps.",
    benefitText: "Up to $10,000 heat pumps + 75%–100% insulation",
    maxAmount: 10000,
    assistanceType: "rebate",
    mechanism: "point_of_sale_rebate",
    portalUrl: "https://www.masssave.com/residential/rebates-and-incentives",
    rentersEligible: true,
  },
  {
    state: "OH",
    stateName: "Ohio",
    subsection: "electricity_gas_water_telecom_bill_assistance",
    agencyName: "Ohio Dept. of Development",
    title: "Ohio PIPP Plus — Percentage of Income Payment Plan",
    summary: "Caps monthly utility bills at 5% of household income for gas or electric (10% if all-electric) year-round for Ohio households at or below 175% FPL, eliminating arrearages with timely payments.",
    benefitText: "Caps bills at 5%–10% of household income",
    assistanceType: "cash",
    mechanism: "monthly_rate_discount",
    portalUrl: "https://development.ohio.gov/individual/energy-assistance/2-pipp-plus",
    rentersEligible: true,
  },
  {
    state: "CO",
    stateName: "Colorado",
    subsection: "energy_efficiency_heat_pump_appliance_rebates",
    agencyName: "Colorado Energy Office",
    title: "Colorado Heat Pump Tax Credit & HEAR Point-of-Sale Rebates",
    summary: "Colorado state heat pump tax credit ($1,500–$3,000) paired with DOE HEAR point-of-sale discounts for low/moderate-income Colorado homeowners and renters.",
    benefitText: "Up to $14,000 HEAR + Colorado Heat Pump Tax Credit",
    maxAmount: 14000,
    assistanceType: "rebate",
    mechanism: "point_of_sale_rebate",
    portalUrl: "https://energyoffice.colorado.gov/home-energy-rebates",
    rentersEligible: true,
  },
  {
    state: "NM",
    stateName: "New Mexico",
    subsection: "solar_incentives_tax_credits",
    agencyName: "New Mexico EMNRD",
    title: "New Mexico Solar Market Development Tax Credit (10% up to $6,000)",
    summary: "Refundable New Mexico state tax credit covering 10% of residential solar installation costs up to $6,000 — remains active in 2026 regardless of federal 25D sunset.",
    benefitText: "10% state tax credit up to $6,000",
    maxAmount: 6000,
    assistanceType: "tax_credit",
    mechanism: "tax_credit",
    portalUrl: "https://www.emnrd.nm.gov/ecmd/tax-incentives/solar-market-development-tax-credit/",
    rentersEligible: false,
  },
];

export async function syncStateEnergyUtilityCat05(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const allCandidates: CanonicalListingInput[] = [];

  for (const s of STATE_ENERGY_PORTALS) {
    allCandidates.push({
      canonicalKey: `cat05:state:${s.state}:energy-portal`,
      slug: `${s.state.toLowerCase()}-state-energy-office-wap-liheap`,
      sourceKey: SOURCE_KEY,
      externalId: `${s.state}-energy-portal`,
      fieldOwnership: "curated",
      primaryCategory: "05",
      subsection: "weatherization_insulation_wap",
      tags: ["state-energy-office", "wap", "liheap", "homes-hear", `state-${s.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: `${s.stateName} (${s.state}) State Energy Office, WAP & LIHEAP Portal`,
      summary: `Official ${s.stateName} residential energy portal (${s.agencyName}) administering DOE Weatherization (WAP), Home Energy Rebates (HOMES/HEAR), and state energy assistance.`,
      department: s.agencyName,
      geography: {
        country: "US",
        scope: "state",
        states: [s.state],
        level: "state",
      },
      audienceTypes: ["homeowner", "individual", "family", "senior"],
      assistanceType: "rebate",
      benefitAmount: {
        displayText: `State DOE WAP, HEAR/HOMES & LIHEAP (${s.state})`,
        kind: "variable",
      },
      dates: { isOngoing: true, renewalPeriod: "annual" },
      status: "ongoing",
      officialApplicationUrl: s.portalUrl,
      officialSourceUrl: s.portalUrl,
      categorySpecificData: {
        subsection: "weatherization_insulation_wap",
        incentiveMechanism: "free_home_retrofit_service",
        propertyEligibility: { homeownersEligible: true, rentersEligible: true },
        incomeLimits: { basis: "fpl_percentage", maxFplPercent: 200 },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    });
  }

  for (const f of FLAGSHIP_STATE_PROGRAMMES) {
    allCandidates.push({
      canonicalKey: `cat05:state:${f.state}:${f.subsection}:${f.title.slice(0, 20).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      slug: `${f.state.toLowerCase()}-${f.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`,
      sourceKey: SOURCE_KEY,
      externalId: `${f.state}-${f.title.slice(0, 32).replace(/[^a-zA-Z0-9]/g, "")}`,
      fieldOwnership: "curated",
      primaryCategory: "05",
      subsection: f.subsection,
      tags: ["state-flagship", `state-${f.state.toLowerCase()}`, f.rentersEligible ? "renters-eligible" : "homeowner-only"],
      entityType: "programme",
      sourceClassification: "government",
      title: f.title,
      summary: f.summary,
      department: f.agencyName,
      geography: {
        country: "US",
        scope: "state",
        states: [f.state],
        level: "state",
      },
      audienceTypes: f.rentersEligible ? ["homeowner", "individual", "family"] : ["homeowner"],
      assistanceType: f.assistanceType,
      benefitAmount: {
        displayText: f.benefitText,
        maxAmount: f.maxAmount ?? null,
        kind: f.maxAmount ? "fixed_or_cap" : "variable",
      },
      dates: { isOngoing: true, renewalPeriod: "annual" },
      status: "open",
      officialApplicationUrl: f.portalUrl,
      officialSourceUrl: f.portalUrl,
      categorySpecificData: {
        subsection: f.subsection,
        incentiveMechanism: f.mechanism,
        propertyEligibility: {
          homeownersEligible: true,
          rentersEligible: f.rentersEligible,
        },
        rebateCaps: f.maxAmount ? { maxTotalUsd: f.maxAmount, stackableWithUtilityRebates: true } : undefined,
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    });
  }

  fetchedCount = allCandidates.length;

  const deadKeys = new Set<string>();
  if (dryRun) {
    const CHUNK = 10;
    for (let i = 0; i < allCandidates.length; i += CHUNK) {
      const slice = allCandidates.slice(i, i + CHUNK);
      const checks = await Promise.all(
        slice.map((cand) => checkUrlReachable(cand.officialSourceUrl, 6000))
      );
      slice.forEach((cand, idx) => {
        if (checks[idx].outcome === "dead_404") {
          deadKeys.add(cand.externalId);
          errors.push({
            externalId: cand.externalId,
            fieldPath: "officialSourceUrl",
            reason: `Dead URL (${checks[idx].httpStatus}): ${cand.officialSourceUrl}`,
          });
        }
      });
    }
  }

  for (const cand of allCandidates) {
    if (deadKeys.has(cand.externalId)) continue;

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: cand.externalId,
      payload: cand,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const res = await upsertCanonicalOpportunity(cand, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
