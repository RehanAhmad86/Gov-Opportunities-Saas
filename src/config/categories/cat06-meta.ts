import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT06_SUBSECTION_LABELS: Record<string, string> = {
  ev_tax_credits_state_rebates: "EV Tax Credits & State Rebates",
  vehicle_micromobility_incentives: "E-Bikes & Clean Mobility Vouchers",
  home_charger_charging_infrastructure: "Home Chargers & Charging Support (EVSE)",
  public_transportation_subsidies: "Public Transit & Paratransit Subsidies",
  clean_vehicle_fleet_incentives: "Clean School Bus & Commercial Fleet Grants",
};

export const CAT06_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Programme",
  opportunity: "Open Grant / Voucher Round",
  service_provider: "EV Fast Charger / Transit Site",
};

export const CAT06_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State / Utility",
  county: "County",
  city: "City / Transit",
};

export const CAT06_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  rebate: "Point-of-Sale / Utility Rebate",
  voucher: "E-Bike / Replacement Voucher",
  grant: "Clean Fleet / EVSE Grant",
  tax_credit: "Tax Credit / Exemption",
  free_service: "Free Transit / Mobility Service",
  loan: "Clean Transport Loan",
};

export const CAT06_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "Nonprofit / Community Only",
  private_foundation: "Private Foundation",
};

export const CAT06_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Individuals & Drivers" },
  { id: "family", label: "Families" },
  { id: "senior", label: "Seniors (65+)" },
  { id: "disability", label: "Disability & Paratransit" },
  { id: "business", label: "Fleets & Businesses" },
];

export const CAT06_MODE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "new_bev", label: "New EV" },
  { id: "used_bev", label: "Used EV" },
  { id: "e_bike_or_cargo_ebike", label: "E-Bike" },
  { id: "home_level2_evse", label: "Home Level 2 Charger" },
  { id: "public_transit_bus_rail_paratransit", label: "Public Transit / Paratransit" },
  { id: "school_bus_or_transit_bus", label: "School & Transit Buses" },
];
