import { syncCuratedCat09 } from "@/services/ingestion/connectors/cat-09/curated-cat09.adapter";
import { syncDataGovCatalogCat09 } from "@/services/ingestion/connectors/cat-09/datagov-catalog.adapter";
import { syncFederalRegisterCat09 } from "@/services/ingestion/connectors/cat-09/federal-register.adapter";
import { syncGrantsGovCat09 } from "@/services/ingestion/connectors/cat-09/grants-gov.adapter";
import { syncCat09Providers } from "@/services/ingestion/connectors/cat-09/hud-arcgis-providers.adapter";
import { syncSamCsvCat09 } from "@/services/ingestion/connectors/cat-09/sam-csv.adapter";
import { syncStateLegalAidCat09 } from "@/services/ingestion/connectors/cat-09/state-legal-aid.adapter";
import { syncUsaspendingCat09 } from "@/services/ingestion/connectors/cat-09/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT09_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat09",
    sourceName: "Federal Register API v1 (DOJ Legal Aid / Victims, HUD Fair Housing & IRS LITC)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat09,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat09",
    sourceName: "USAspending.gov API v2 (Category 09 OVC VOCA, OVW LAV, FHAP, LITC & Eviction ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat09,
  },
  {
    batch: 2,
    sourceKey: "curated_cat09",
    sourceName:
      "Curated Cat. 09 LSC Civil Legal Aid, ABA Free Legal Answers, HUD Eviction/FHAP, OVW, EOIR & LITC",
    department: "LSC / DOJ EOIR / OVW / OVC / HUD FHEO / IRS TAS / Nonprofits",
    sourceType: "download",
    endpointOrUrl: "https://www.lsc.gov/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat09,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat09",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 09 Legal Aid & Victim ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat09,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat09",
    sourceName: "Grants.gov Public API (Eviction Protection, OVW LAV, Fair Housing & LITC NOFOs)",
    department: "DOJ / HUD / IRS / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat09,
  },
  {
    batch: 4,
    sourceKey: "state_legal_aid_cat09",
    sourceName: "50-State + DC LawHelp & Court Self-Help Portals + Eviction Right-to-Counsel",
    department: "State Access to Justice Commissions & Municipal RTC Offices",
    sourceType: "download",
    endpointOrUrl: "https://www.lawhelp.org/",
    updateFrequency: "Monthly",
    runner: syncStateLegalAidCat09,
  },
  {
    batch: 4,
    sourceKey: "cat09_providers",
    sourceName:
      "HUD Open Data ArcGIS (FHAP Enforcement & FHIP Fair Housing Legal Grantees) + Municipal Legal Offices",
    department: "HUD FHEO Open Data / Municipal Housing Rights",
    sourceType: "api",
    endpointOrUrl:
      "https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/Fair_Housing_Assistance_Program_Grantees/FeatureServer/0/query",
    updateFrequency: "Monthly",
    runner: syncCat09Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat09",
    sourceName: "Data.gov Catalog v4 (Fair Housing, LSC & Victim Compensation Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat09,
  },
];

export async function runCategory09Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("09", CAT09_SOURCES, options);
}
