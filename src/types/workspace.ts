export const PIPELINE_STAGE_LIST = [
  "shortlisted",
  "checking_eligibility",
  "gathering_docs",
  "in_progress",
  "submitted",
  "waitlisted",
  "awarded",
  "archived",
] as const;

export const DENIAL_REASON_OPTIONS = [
  { code: "", label: "Not specified" },
  { code: "missing_docs", label: "Missing / Incomplete Documents" },
  { code: "income_over_limit", label: "Income or Asset Cap Exceeded" },
  { code: "missed_interview", label: "Missed Interview / Appointment" },
  { code: "deadline_missed", label: "Filing / Recertification Deadline Missed" },
  { code: "ineligible_entity", label: "Household / Entity Rule Mismatch" },
  { code: "other", label: "Other Agency Reason" },
] as const;

import type {
  DenialReasonCode,
  PipelinePriority,
  PipelineStage,
} from "@/models/PipelineItem";
import type { ReadinessStatus, ReadinessTrack } from "@/models/DocumentReadiness";
import type { SavedToolId } from "@/models/SavedCalculation";
import type { AppealWindowGuide } from "@/config/compliance/appeal-windows";
import type {
  CliffWarningItem,
  StackingRecommendation,
} from "@/config/compliance/stacking-rules";
import type { PdfQuotaKey, PdfTemplateType } from "@/models/ExportLog";
import type {
  ApplicantProfile,
  ConciergeRequestStatus,
} from "@/models/MissingGrantRequest";
import type { FeedbackStatus } from "@/models/PublicFeedback";

export interface ChecklistItemDTO {
  id: string;
  label: string;
  required: boolean;
  completed: boolean;
  completedAt: string | null;
}

export interface PipelineItemDTO {
  id: string;
  opportunityId: string | null;
  sourceType: "catalog" | "concierge_option" | "manual_custom";
  title: string;
  slug: string;
  department: string;
  primaryCategory: string;
  officialUrl: string;
  isLoanNotGrant: boolean;
  estimatedAwardUsd: number | null;
  actualAwardUsd: number | null;
  agencyCloseDate: string | null;
  customDeadlineAt: string | null;
  remindMeAt: string | null;
  stage: PipelineStage;
  priority: PipelinePriority;
  submittedAt: string | null;
  decisionAt: string | null;
  awardedAt: string | null;
  denialReasonCode: DenialReasonCode;
  appealDeadlineAt: string | null;
  checklistItems: ChecklistItemDTO[];
  portalSubmissionRef: string;
  notes: string;
  updatedAt: string;
  appealGuide: AppealWindowGuide | null;
}

export interface SavedCalculationDTO {
  id: string;
  toolId: SavedToolId;
  ruleYear: number;
  stateCode: string;
  label: string;
  headlineVerdict: string;
  estimatedValueUsd: number | null;
  inputsSnapshot: Record<string, unknown>;
  resultSummary: Record<string, unknown>;
  ruleUpdatedNeedsReview: boolean;
  createdAt: string;
}

export interface ReadinessCustomFieldDTO {
  label: string;
  value: string;
}

export interface DocumentReadinessDTO {
  id: string;
  track: ReadinessTrack;
  itemKey: string;
  label: string;
  categoryTag: string;
  requiredFor: string;
  isCustom: boolean;
  status: ReadinessStatus;
  freshUntilDate: string | null;
  reminderDaysBefore: number;
  lastVerifiedAt: string | null;
  notes: string;
  customFields: ReadinessCustomFieldDTO[];
}

export interface RenewalTrackerDTO {
  id: string;
  programTitle: string;
  primaryCategory: string;
  pipelineItemId: string | null;
  isSamUei: boolean;
  awardedDate: string | null;
  nextRenewalDate: string;
  renewalCycleMonths: number;
  officialPortalUrl: string;
  status: "active" | "completed" | "lapsed";
  notes: string;
}

export interface StackingAdvisoryReportDTO {
  accessLevel: "locked" | "notes" | "full" | "full_cross_category";
  recommendations: StackingRecommendation[];
  warnings: CliffWarningItem[];
  loanCountInPipeline: number;
  activeGrantCountInPipeline: number;
}

export interface ExportLogDTO {
  id: string;
  templateType: PdfTemplateType;
  quotaKey: PdfQuotaKey;
  filename: string;
  titleSummary: string;
  itemCount: number;
  filtersSummary: string;
  byteSize: number;
  status: "generated" | "failed";
  createdAt: string;
}

export const APPLICANT_PROFILE_LIST = [
  "individual_family",
  "senior",
  "veteran_disability",
  "student",
  "small_business",
  "nonprofit_501c3",
  "agriculture",
] as const;

export interface CuratedOptionDTO {
  id: string;
  title: string;
  administeringAgency: string;
  officialUrl: string;
  primaryCategory: string;
  isLoanNotGrant: boolean;
  estimatedBenefitText: string;
  estimatedAmountUsd: number | null;
  eligibilityHighlight: string;
  deadlineDate: string | null;
  importedPipelineItemId: string | null;
  promotedOpportunityId: string | null;
}

export interface MissingGrantRequestDTO {
  id: string;
  title: string;
  applicantProfile: ApplicantProfile;
  state: string;
  countyOrCity: string;
  zip: string;
  categoryHints: string[];
  needSummary: string;
  targetAmountUsd: number | null;
  deadlineNeededBy: string | null;
  grantsOnlyRequired: boolean;
  status: ConciergeRequestStatus;
  userPlanTierAtSubmit: string;
  priorityWeight: number;
  curatedOptions: CuratedOptionDTO[];
  staffResponseNote: string;
  fulfilledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRequestQueueItemDTO extends MissingGrantRequestDTO {
  requesterName: string;
  requesterEmail: string;
}

export interface PublicFeedbackDTO {
  id: string;
  name: string;
  email: string;
  topic: string;
  stateCode: string;
  message: string;
  status: FeedbackStatus;
  createdAt: string;
}
