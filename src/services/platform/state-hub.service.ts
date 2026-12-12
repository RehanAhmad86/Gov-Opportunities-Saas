import { cacheLife } from "next/cache";
import { getRegisteredCategoryByCode } from "@/config/categories/category-registry";
import {
  US_STATE_HUB_ENTRIES,
  getUsStateName,
} from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { redactOpportunityListItem } from "@/lib/auth/content-access";
import { OpportunityModel } from "@/models/Opportunity";
import { RfpModel } from "@/models/Rfp";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import { serializeOpportunity } from "@/services/platform/discovery-hub.service";
import type { OpportunityListItemDTO } from "@/types/cat01-discovery";

export interface StateHubSummaryItem {
  code: string;
  name: string;
  slug: string;
  href: string;
  stateProgramCount: number;
  openRfpCount: number;
  localOfficeCount: number;
}

export interface StateHubRfpItem {
  slug: string;
  title: string;
  agency: string;
  solicitationNumber: string;
  noticeType: string;
  setAside: string;
  popCity: string;
  responseDeadline: string | null;
}

export interface StateHubOfficeItem {
  id: string;
  name: string;
  providerType: string;
  city: string;
  county: string;
  phone: string;
  officialUrl: string;
}

export interface StateHubCategoryCount {
  code: string;
  name: string;
  href: string;
  count: number;
}

export interface StateHubDetailData {
  stateCode: string;
  stateName: string;
  stateProgramCount: number;
  nationwideCount: number;
  openRfpCount: number;
  localOfficeCount: number;
  stateItems: OpportunityListItemDTO[];
  nationwideItems: OpportunityListItemDTO[];
  openRfps: StateHubRfpItem[];
  localOffices: StateHubOfficeItem[];
  topCategories: StateHubCategoryCount[];
}

export async function getCachedAllStateHubSummaries(): Promise<{
  totalNationwide: number;
  totalOpenRfps: number;
  states: StateHubSummaryItem[];
}> {
  "use cache";
  cacheLife("hours");

  const empty = {
    totalNationwide: 0,
    totalOpenRfps: 0,
    states: US_STATE_HUB_ENTRIES.map((s) => ({
      ...s,
      stateProgramCount: 0,
      openRfpCount: 0,
      localOfficeCount: 0,
    })),
  };

  if (!process.env.MONGODB_URI?.trim()) {
    return empty;
  }

  try {
    await connectToDatabase();

    const [oppCounts, nationwideCount, rfpCounts, officeCounts] =
      await Promise.all([
        OpportunityModel.aggregate<{ _id: string; count: number }>([
          { $match: { status: { $ne: "closed" } } },
          { $unwind: "$geography.states" },
          { $match: { "geography.states": { $ne: "ALL" } } },
          { $group: { _id: "$geography.states", count: { $sum: 1 } } },
        ]),
        OpportunityModel.countDocuments({
          status: { $ne: "closed" as const },
          "geography.states": "ALL",
        }),
        RfpModel.aggregate<{ _id: string; count: number }>([
          { $match: { status: "open", popState: { $ne: "" } } },
          { $group: { _id: "$popState", count: { $sum: 1 } } },
        ]),
        ServiceProviderModel.aggregate<{ _id: string; count: number }>([
          { $match: { status: { $ne: "closed" } } },
          { $group: { _id: "$geography.state", count: { $sum: 1 } } },
        ]),
      ]);

    const oppMap = new Map(oppCounts.map((r) => [String(r._id).toUpperCase(), r.count]));
    const rfpMap = new Map(rfpCounts.map((r) => [String(r._id).toUpperCase(), r.count]));
    const officeMap = new Map(officeCounts.map((r) => [String(r._id).toUpperCase(), r.count]));

    let totalOpenRfps = 0;
    for (const c of rfpMap.values()) totalOpenRfps += c;

    return {
      totalNationwide: nationwideCount,
      totalOpenRfps,
      states: US_STATE_HUB_ENTRIES.map((s) => ({
        ...s,
        stateProgramCount: oppMap.get(s.code) ?? 0,
        openRfpCount: rfpMap.get(s.code) ?? 0,
        localOfficeCount: officeMap.get(s.code) ?? 0,
      })),
    };
  } catch (err) {
    console.warn("[state-hub] Failed to load state summaries:", err);
    return empty;
  }
}

export async function getCachedStateHubData(
  stateCode: string
): Promise<StateHubDetailData> {
  "use cache";
  cacheLife("hours");

  const code = stateCode.trim().toUpperCase();
  const stateName = getUsStateName(code);

  const empty: StateHubDetailData = {
    stateCode: code,
    stateName,
    stateProgramCount: 0,
    nationwideCount: 0,
    openRfpCount: 0,
    localOfficeCount: 0,
    stateItems: [],
    nationwideItems: [],
    openRfps: [],
    localOffices: [],
    topCategories: [],
  };

  if (!process.env.MONGODB_URI?.trim()) {
    return empty;
  }

  try {
    await connectToDatabase();

    const stateFilter = {
      status: { $ne: "closed" as const },
      "geography.states": code,
    };
    const nationwideFilter = {
      status: { $ne: "closed" as const },
      "geography.states": "ALL",
    };
    const rfpFilter = { status: "open", popState: code };
    const officeFilter = {
      status: { $ne: "closed" as const },
      "geography.state": code,
    };

    const [
      stateProgramCount,
      nationwideCount,
      openRfpCount,
      localOfficeCount,
      rawStateDocs,
      rawNationwideDocs,
      rawRfps,
      rawOffices,
      catAgg,
    ] = await Promise.all([
      OpportunityModel.countDocuments(stateFilter),
      OpportunityModel.countDocuments(nationwideFilter),
      RfpModel.countDocuments(rfpFilter),
      ServiceProviderModel.countDocuments(officeFilter),
      OpportunityModel.find(stateFilter)
        .sort({ isLoanNotGrant: 1, status: 1, updatedAt: -1 })
        .limit(18)
        .lean(),
      OpportunityModel.find(nationwideFilter)
        .sort({ isLoanNotGrant: 1, "geography.level": 1, updatedAt: -1 })
        .limit(6)
        .lean(),
      RfpModel.find(rfpFilter)
        .select("slug title agency solicitationNumber noticeType setAside popCity responseDeadline")
        .sort({ responseDeadline: 1 })
        .limit(8)
        .lean(),
      ServiceProviderModel.find(officeFilter)
        .select("name providerType geography phone officialUrl")
        .sort({ name: 1 })
        .limit(6)
        .lean(),
      OpportunityModel.aggregate<{ _id: string; count: number }>([
        { $match: { status: { $ne: "closed" }, "geography.states": { $in: [code, "ALL"] } } },
        { $group: { _id: "$primaryCategory", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
    ]);

    const stateItems = rawStateDocs.map((d) =>
      redactOpportunityListItem(serializeOpportunity(d as unknown as Record<string, unknown>))
    );
    const nationwideItems = rawNationwideDocs.map((d) =>
      redactOpportunityListItem(serializeOpportunity(d as unknown as Record<string, unknown>))
    );

    const openRfps: StateHubRfpItem[] = rawRfps.map((r) => {
      const rec = r as unknown as Record<string, unknown>;
      return {
        slug: String(rec.slug ?? ""),
        title: String(rec.title ?? ""),
        agency: String(rec.agency ?? "Federal Agency"),
        solicitationNumber: String(rec.solicitationNumber ?? ""),
        noticeType: String(rec.noticeType ?? "Solicitation"),
        setAside: String(rec.setAside ?? ""),
        popCity: String(rec.popCity ?? ""),
        responseDeadline: rec.responseDeadline
          ? new Date(String(rec.responseDeadline)).toISOString()
          : null,
      };
    });

    const localOffices: StateHubOfficeItem[] = rawOffices.map((o) => {
      const rec = o as unknown as Record<string, unknown>;
      const geo = (rec.geography ?? {}) as Record<string, unknown>;
      return {
        id: String(rec._id),
        name: String(rec.name ?? ""),
        providerType: String(rec.providerType ?? "Assistance Office"),
        city: String(geo.city ?? ""),
        county: String(geo.county ?? ""),
        phone: String(rec.phone ?? ""),
        officialUrl: String(rec.officialUrl ?? ""),
      };
    });

    const topCategories: StateHubCategoryCount[] = [];
    for (const row of catAgg) {
      const reg = getRegisteredCategoryByCode(String(row._id));
      if (!reg) continue;
      topCategories.push({
        code: reg.code,
        name: reg.title,
        href: reg.href,
        count: row.count,
      });
    }

    return {
      stateCode: code,
      stateName,
      stateProgramCount,
      nationwideCount,
      openRfpCount,
      localOfficeCount,
      stateItems,
      nationwideItems,
      openRfps,
      localOffices,
      topCategories,
    };
  } catch (err) {
    console.warn("[state-hub] Failed state hub query:", code, err);
    return empty;
  }
}
