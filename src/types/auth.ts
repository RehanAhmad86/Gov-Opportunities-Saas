import type {
  AccountStatus,
  PlanTier,
  SubscriptionStatus,
  UserRole,
} from "@/models/User";

export interface AuthUserDTO {
  id: string;
  fullName: string;
  displayName: string;
  email: string | null;
  phoneMasked: string | null;
  primaryContactChannel: "email" | "phone";
  homeState: string;
  timezone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  planSnapshot: {
    tier: PlanTier;
    status: SubscriptionStatus;
    billingInterval: "monthly" | "annual" | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  };
  usage: {
    windowEndsAt: string;
    pdfBriefsUsedThisWindow: number;
    pdfReportsUsedThisWindow: number;
    pdfComparesUsedThisWindow: number;
    conciergeRequestsUsedThisWindow: number;
    savedPipelineCount: number;
    savedCalculationsCount: number;
    readinessItemsCount: number;
    activeRenewalsCount: number;
    freeSearchesUsed: number;
    freeCalculatorRunsUsed: number;
    calculatorRunsUsedThisWindow: number;
  };
  calendarFeedEnabled: boolean;
}
