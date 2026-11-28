import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT05_SUBSECTION_LABELS: Record<string, string> = {
  solar_incentives_tax_credits: "Solar Incentives & Tax Credits",
  electricity_gas_water_telecom_bill_assistance:
    "Electric, Gas, Water & Lifeline Bill Aid",
  weatherization_insulation_wap: "Home Insulation & Weatherization (WAP)",
  energy_efficiency_heat_pump_appliance_rebates:
    "Heat Pump & Appliance Rebates (HOMES / HEAR)",
  heating_cooling_programmes: "Summer Cooling & Winter Heating Aid",
};

export const CAT05_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Programme",
  opportunity: "Open Grant Cycle",
  service_provider: "CAA / WAP / Cooling Site",
};

export const CAT05_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State Energy / Utility",
  county: "County",
  city: "City",
};

export const CAT05_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  rebate: "Point-of-Sale / Rate Rebate",
  free_service: "Free Weatherization / AC",
  cash: "Utility Bill Payment Aid",
  tax_credit: "State Solar / Heat Credit",
  grant: "Clean Energy Grant",
  loan: "Rural Energy Loan",
};

export const CAT05_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "Nonprofit / Community Only",
  private_foundation: "Private Foundation",
};

export const CAT05_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "homeowner", label: "Homeowners" },
  { id: "individual", label: "Renters & Individuals" },
  { id: "family", label: "Families" },
  { id: "senior", label: "Seniors" },
];

export const CAT05_TECH_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "heat_pump_hvac", label: "Heat Pump HVAC" },
  { id: "heat_pump_water_heater", label: "Heat Pump Water Heater" },
  { id: "insulation_air_sealing", label: "Insulation & Air Sealing" },
  { id: "electric_panel_wiring", label: "Electrical Panel & Wiring" },
  { id: "solar_pv", label: "Solar & Battery" },
  { id: "utility_bill_relief", label: "Electric / Gas / Phone Bill" },
];
