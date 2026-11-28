import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT11_SUBSECTION_LABELS: Record<string, string> = {
  federal_state_nonprofit_grants: "Federal & State Nonprofit Grants",
  community_development_capacity: "Community Development & Capacity (CDBG/USDA)",
  charitable_social_impact: "Charitable & Social Impact Programmes",
  arts_humanities_science_research: "Arts, Humanities, Museums & Libraries",
  foundation_direct_opportunities: "Direct Private Foundations (Non-Gov)",
};

export const CAT11_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Grantmaking Framework",
  opportunity: "Open Federal / State NOFO",
  service_provider: "IRS 990 Foundation Funder",
};

export const CAT11_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal / National",
  state: "State Arts / State Grants",
  county: "County",
  city: "City CDBG / Local",
};

export const CAT11_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "Community Foundation / Nonprofit Partner",
  private_foundation: "Private Foundation Only (IRS 990-PF)",
};

export const CAT11_PROVIDER_TYPE_LABELS: Record<string, string> = {
  community_foundation_funder: "Community Foundation (IRS 990)",
  private_foundation_grantmaker: "Private Grantmaking Foundation (IRS 990-PF)",
};

export const CAT11_ORG_STATUS_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "501c3_public_charity", label: "501(c)(3) Public Charity" },
  { id: "fiscally_sponsored_project", label: "Fiscally Sponsored / Non-501(c)(3)" },
  { id: "faith_based_organization", label: "Faith-Based Organization (FEMA NSGP)" },
  { id: "tribal_nonprofit", label: "Tribal Nonprofit" },
  { id: "museum_or_library", label: "Museum, Archive or Library (IMLS)" },
];

export const CAT11_NTEE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "A", label: "A — Arts, Culture & Humanities" },
  { id: "B", label: "B — Education & Research" },
  { id: "E", label: "E — Community Health" },
  { id: "L", label: "L — Housing & Community Dev" },
  { id: "P", label: "P — Human Services & Youth" },
  { id: "S", label: "S — Community Capacity & Civil Rights" },
  { id: "X", label: "X — Faith-Based / Security (NSGP)" },
];

export const CAT11_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "nonprofit", label: "501(c)(3) Nonprofits & NGOs" },
  { id: "senior", label: "Senior Service Orgs (RSVP/FGP)" },
];
