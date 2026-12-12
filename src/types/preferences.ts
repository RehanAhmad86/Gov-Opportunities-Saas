import type { ApplicantTrack, DigestFrequency } from "@/models/UserPreference";
import type { FinderGoalKey } from "@/lib/validation/platform-query-params";
import type { AudienceType, GovLevel } from "@/types/ingestion";

export interface SavedFinderPresetDTO {
  id: string;
  name: string;
  q: string;
  state: string;
  goal: FinderGoalKey;
  audience: "" | AudienceType;
  level: "" | GovLevel;
  grantsOnly: boolean;
  govOnly: boolean;
  createdAt: string;
}

export interface UserPreferenceDTO {
  userId: string;
  primaryState: string;
  additionalStates: string[];
  county: string;
  zip: string;
  includeNationalFederal: boolean;
  includeRfpMatches: boolean;
  categoryCodes: string[];
  entityTypes: AudienceType[];
  applicantTrack: ApplicantTrack;
  grantsOnly: boolean;
  govOnly: boolean;
  minAwardUsd: number | null;
  savedFinderPresets: SavedFinderPresetDTO[];
  emailEnabled: boolean;
  digestFrequency: DigestFrequency;
  preferredSendHourLocal: number;
  notifyNewMatchingGrants: boolean;
  notifyDeadlineDaysBefore: number[];
  notifyPolicyChanges: boolean;
  notifyRuleUpdates: boolean;
  lastDigestSentAt: string | null;
  updatedAt: string;
}

export interface AlertMatchPreviewDTO {
  matchingOpportunitiesCount: number;
  upcomingDeadlinesCount: number;
  policyAlertsCount: number;
  matchingRfpsCount: number;
  sampleOpportunities: Array<{
    id: string;
    slug: string;
    title: string;
    primaryCategory: string;
    closeDate: string | null;
    isLoanNotGrant: boolean;
    officialUrl: string;
  }>;
  samplePolicyAlerts: Array<{
    documentNumber: string;
    title: string;
    agencySlug: string;
    primaryCategory: string;
    publicationDate: string;
    htmlUrl: string;
  }>;
  sampleRfps: Array<{
    slug: string;
    title: string;
    agency: string;
    solicitationNumber: string;
    popState: string;
    responseDeadline: string | null;
    samUrl: string;
  }>;
}
