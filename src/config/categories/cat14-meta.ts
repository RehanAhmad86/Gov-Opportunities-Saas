import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT14_SUBSECTION_LABELS: Record<string, string> = {
  environmental_grants_epa: "EPA & NOAA Environmental Grants (Brownfields / SRF / P2)",
  renewable_energy_climate_funding: "Renewable, Green Banks & Clean Electricity (§45Y/§48E)",
  conservation_programmes: "Wildlife, Wetlands & Urban Forestry (USFWS / USFS / NFWF)",
  water_recycling_rebates: "Water, Turf Replacement & Recycling Rebates",
  clean_tech_green_business_incentives: "Clean Hydrogen (§45V), Fuel (§45Z) & Carbon (§45Q)",
};

export const CAT14_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Environmental / Tax / Water Program",
  opportunity: "Open Federal NOFO / Rebate / Conservation Cycle",
  service_provider: "Public Water Utility / State Env Agency",
};

export const CAT14_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal / EPA / DOI / NOAA",
  state: "State Dept. of Environment / SRF",
  county: "County / Watershed District",
  city: "Municipal Water Utility / City",
};

export const CAT14_DOMAIN_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "water_conservation_turf_rebate", label: "Water Conservation & Turf Rebates" },
  { id: "recycling_circular_economy", label: "Recycling & Circular Economy (SWIFR)" },
  { id: "brownfields_remediation", label: "Brownfields Remediation (66.818)" },
  { id: "air_quality_diesel_reduction", label: "Air Quality & Port/Nonroad Diesel" },
  { id: "wildlife_wetlands_urban_forestry", label: "Wildlife, Wetlands & Urban Forestry" },
  { id: "clean_hydrogen_fuel_carbon_tech", label: "Clean Hydrogen (§45V), §45Z & §45Q" },
  { id: "industrial_or_utility_clean_energy", label: "Green Banks & §45Y/§48E Clean Power" },
];

export const CAT14_APPLICANT_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "residential_water_customer", label: "Household / Water Utility Customer" },
  { id: "commercial_or_green_business", label: "Clean-Tech / Green Business" },
  { id: "municipality_or_water_district", label: "City, County or Water District" },
  { id: "nonprofit_or_watershed_group", label: "Nonprofit / Watershed / Land Trust" },
  { id: "tribal_nation", label: "Tribal Nation" },
  { id: "private_nonfarm_landowner", label: "Private Non-Farm Landowner" },
];

export const CAT14_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Gov / Public Water Utility",
  nonprofit_community: "NFWF / Land Trust / Conservation Partner",
  private_foundation: "Private Environmental Foundation",
};

export const CAT14_PROVIDER_TYPE_LABELS: Record<string, string> = {
  state_env_srf_agency: "State Environment & Clean/Drinking Water SRF Agency",
  public_water_utility: "Public Water System (EPA Envirofacts PWS)",
  conservation_funder_hub: "Conservation / WaterSMART Regional Hub",
};

export const CAT14_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "homeowner", label: "Households & Property Owners" },
  { id: "business", label: "Clean-Tech & Commercial Businesses" },
  { id: "nonprofit", label: "Nonprofits & Watershed Groups" },
  { id: "farmer", label: "Rural Landowners & Water Districts" },
];
