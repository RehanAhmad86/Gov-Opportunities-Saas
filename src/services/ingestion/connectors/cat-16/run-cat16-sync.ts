import { syncCuratedCat16 } from "@/services/ingestion/connectors/cat-16/curated-cat16.adapter";
import { syncDataGovCatalogCat16 } from "@/services/ingestion/connectors/cat-16/datagov-catalog.adapter";
import { syncFederalRegisterCat16 } from "@/services/ingestion/connectors/cat-16/federal-register.adapter";
import { syncGrantsGovCat16 } from "@/services/ingestion/connectors/cat-16/grants-gov.adapter";
import { syncSamCsvCat16 } from "@/services/ingestion/connectors/cat-16/sam-csv.adapter";
import { syncStateVetDisabilityCat16 } from "@/services/ingestion/connectors/cat-16/state-vet-disability.adapter";
import { syncUsaspendingCat16 } from "@/services/ingestion/connectors/cat-16/usaspending.adapter";
import { syncCat16Providers } from "@/services/ingestion/connectors/cat-16/va-gids-providers.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT16_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat16",
    sourceName: "Federal Register API v1 (VA Compensation/Housing/GI Bill & SSA Disability SGA)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat16,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat16",
    sourceName: "USAspending.gov API v2 (Cat. 16 VA, VR 84.126, AT 93.464, JVSG 17.801 & SSDI 96.001)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl: "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat16,
  },
  {
    batch: 2,
    sourceKey: "curated_cat16",
    sourceName:
      "Curated Cat. 16 SSDI/SSI (<65), ABLE (<46), State VR, Access Pass, VA Comp/Pension A&A, SAH/SHA/HISA, GI Bill/VET TEC 2.0 & MySBA VetCert",
    department: "VA / SSA / DOL VETS / RSA / SBA",
    sourceType: "download",
    endpointOrUrl: "https://www.va.gov/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat16,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat16",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 16 VA, VR, CIL & SSDI ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat16,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat16",
    sourceName: "Grants.gov Public API (VA, DOL-VETS, ED & ACL Disability/Veteran NOFOs)",
    department: "Grants.gov / VA / DOL-VETS / ED / ACL",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat16,
  },
  {
    batch: 4,
    sourceKey: "state_vet_cat16",
    sourceName: "50-State + DC Veterans Affairs (NASDVA), 100% P&T Property Tax Relief, ABLE (<46) & VR",
    department: "State Departments of Veterans Affairs & State VR/ABLE",
    sourceType: "download",
    endpointOrUrl: "https://www.nasdva.us/",
    updateFrequency: "Monthly",
    runner: syncStateVetDisabilityCat16,
  },
  {
    batch: 4,
    sourceKey: "cat16_providers",
    sourceName: "VA GIDS GI Bill Institutions + 51 State DVA Agencies + ILRU CILs / NDRN / Ticket to Work",
    department: "VA Education Service (GIDS) / NASDVA / ILRU / NDRN",
    sourceType: "api",
    endpointOrUrl: "https://www.va.gov/gids/v1/institutions",
    updateFrequency: "Monthly",
    runner: syncCat16Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat16",
    sourceName: "Data.gov Catalog v4 (VA Disability, GIDS GI Bill & Vocational Rehab Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat16,
  },
];

export async function runCategory16Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("16", CAT16_SOURCES, options);
}
