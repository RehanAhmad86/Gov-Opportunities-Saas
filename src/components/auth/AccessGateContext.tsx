"use client";

import { usePathname } from "next/navigation";
import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import UpgradeUnlockModal from "@/components/auth/UpgradeUnlockModal";
import { isAuthUserPaid } from "@/lib/auth/plan-status";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";
import type { AuthUserDTO } from "@/types/auth";

interface AccessGateContextValue {
  authResolved: boolean;
  isPaid: boolean;
  isGuest: boolean;
  searchTrial: SearchTrialStatusDTO;
  savedOpportunityIds: Set<string>;
  markOpportunitySaved: (opportunityId: string) => void;
  syncAccessState: (next: {
    isPaid?: boolean;
    isGuest?: boolean;
    searchTrial?: SearchTrialStatusDTO;
  }) => void;
  openUnlockModal: (opts?: { headline?: string; subline?: string }) => void;
  closeUnlockModal: () => void;
}

const DEFAULT_TRIAL: SearchTrialStatusDTO = {
  isUnlimited: false,
  limit: 1,
  used: 0,
  remaining: 1,
  exhausted: false,
};

const AUTO_MODAL_SESSION_KEY = "fga_auto_modal_seen";
const AUTO_MODAL_DELAY_MS = 5000;
const AUTO_MODAL_EXCLUDED_PREFIXES = [
  "/login",
  "/register",
  "/grants/pricing",
  "/pricing",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/dashboard/billing",
];

function isExcludedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return AUTO_MODAL_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

const AccessGateContext = createContext<AccessGateContextValue>({
  authResolved: false,
  isPaid: false,
  isGuest: true,
  searchTrial: DEFAULT_TRIAL,
  savedOpportunityIds: new Set<string>(),
  markOpportunitySaved: () => {},
  syncAccessState: () => {},
  openUnlockModal: () => {},
  closeUnlockModal: () => {},
});

function AutoModalScheduler({
  authResolved,
  isPaid,
  modalOpen,
  onTrigger,
}: {
  authResolved: boolean;
  isPaid: boolean;
  modalOpen: boolean;
  onTrigger: () => void;
}) {
  const pathname = usePathname();

  useEffect(() => {
    if (!authResolved || isPaid || modalOpen || isExcludedPath(pathname)) {
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(AUTO_MODAL_SESSION_KEY) === "1"
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (
        window.sessionStorage.getItem(AUTO_MODAL_SESSION_KEY) === "1" ||
        isExcludedPath(window.location.pathname)
      ) {
        return;
      }
      window.sessionStorage.setItem(AUTO_MODAL_SESSION_KEY, "1");
      onTrigger();
    }, AUTO_MODAL_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [authResolved, isPaid, modalOpen, pathname, onTrigger]);

  return null;
}

export function AccessGateProvider({ children }: { children: ReactNode }) {
  const [authResolved, setAuthResolved] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [isGuest, setIsGuest] = useState(true);
  const [searchTrial, setSearchTrial] =
    useState<SearchTrialStatusDTO>(DEFAULT_TRIAL);
  const [savedOpportunityIds, setSavedOpportunityIds] = useState<Set<string>>(
    () => new Set()
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [modalCopy, setModalCopy] = useState<{
    headline?: string;
    subline?: string;
  }>({});
  const [returnToPath, setReturnToPath] = useState<string>("");

  // Resolve real user session globally (covers Home, Calculators & unhydrated routes)
  useEffect(() => {
    let active = true;
    const resolveAuth = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            user?: AuthUserDTO | null;
          };
          const user = data.authenticated ? (data.user ?? null) : null;
          const paid = isAuthUserPaid(user);
          setIsGuest(!user);
          setIsPaid(paid);
          if (user && paid) {
            try {
              const pipeRes = await fetch("/api/workspace/pipeline", {
                cache: "no-store",
              });
              if (!active) return;
              if (pipeRes.ok) {
                const pipeJson = (await pipeRes.json()) as {
                  items?: Array<{ opportunityId?: string | null }>;
                };
                const ids = new Set<string>();
                for (const item of pipeJson.items ?? []) {
                  if (item.opportunityId) ids.add(String(item.opportunityId));
                }
                setSavedOpportunityIds(ids);
              }
            } catch {
              // Ignore transient pipeline sync errors
            }
          } else {
            setSavedOpportunityIds(new Set());
          }
        } else {
          setIsGuest(true);
          setIsPaid(false);
          setSavedOpportunityIds(new Set());
        }
      } catch {
        // Ignore transient network errors
      } finally {
        if (active) setAuthResolved(true);
      }
    };

    void resolveAuth();
    const onAuthChanged = () => {
      void resolveAuth();
    };
    window.addEventListener("fga-auth-changed", onAuthChanged);
    return () => {
      active = false;
      window.removeEventListener("fga-auth-changed", onAuthChanged);
    };
  }, []);

  const captureReturnTo = useCallback(() => {
    if (typeof window === "undefined") return;
    const curr = `${window.location.pathname}${window.location.search}`;
    if (!isExcludedPath(window.location.pathname) && curr.startsWith("/")) {
      setReturnToPath(curr);
    }
  }, []);

  const markOpportunitySaved = useCallback((opportunityId: string) => {
    setSavedOpportunityIds((prev) => {
      if (prev.has(opportunityId)) return prev;
      const next = new Set(prev);
      next.add(opportunityId);
      return next;
    });
  }, []);

  const syncAccessState = useCallback(
    (next: {
      isPaid?: boolean;
      isGuest?: boolean;
      searchTrial?: SearchTrialStatusDTO;
    }) => {
      if (typeof next.isPaid === "boolean") setIsPaid(next.isPaid);
      if (typeof next.isGuest === "boolean") setIsGuest(next.isGuest);
      if (next.searchTrial) setSearchTrial(next.searchTrial);
      setAuthResolved(true);
    },
    []
  );

  const openUnlockModal = useCallback(
    (opts?: { headline?: string; subline?: string }) => {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(AUTO_MODAL_SESSION_KEY, "1");
      }
      captureReturnTo();
      setModalCopy(opts ?? {});
      setModalOpen(true);
    },
    [captureReturnTo]
  );

  const closeUnlockModal = useCallback(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(AUTO_MODAL_SESSION_KEY, "1");
    }
    setModalOpen(false);
  }, []);

  const handleAutoTrigger = useCallback(() => {
    captureReturnTo();
    setModalCopy({});
    setModalOpen(true);
  }, [captureReturnTo]);

  const value = useMemo(
    () => ({
      authResolved,
      isPaid,
      isGuest,
      searchTrial,
      savedOpportunityIds,
      markOpportunitySaved,
      syncAccessState,
      openUnlockModal,
      closeUnlockModal,
    }),
    [
      authResolved,
      isPaid,
      isGuest,
      searchTrial,
      savedOpportunityIds,
      markOpportunitySaved,
      syncAccessState,
      openUnlockModal,
      closeUnlockModal,
    ]
  );

  return (
    <AccessGateContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        <AutoModalScheduler
          authResolved={authResolved}
          isPaid={isPaid}
          modalOpen={modalOpen}
          onTrigger={handleAutoTrigger}
        />
      </Suspense>
      <UpgradeUnlockModal
        open={modalOpen}
        onClose={closeUnlockModal}
        isGuest={isGuest}
        headline={modalCopy.headline}
        subline={modalCopy.subline}
        returnTo={returnToPath || undefined}
      />
    </AccessGateContext.Provider>
  );
}

export function useAccessGate() {
  return useContext(AccessGateContext);
}

export function AccessGateHydrator({
  isPaid,
  isGuest,
  searchTrial,
  searchBlocked,
}: {
  isPaid: boolean;
  isGuest: boolean;
  searchTrial?: SearchTrialStatusDTO;
  searchBlocked?: boolean;
}) {
  const { syncAccessState, openUnlockModal } = useAccessGate();

  useEffect(() => {
    syncAccessState({ isPaid, isGuest, searchTrial });
    if (searchBlocked && !isPaid) {
      openUnlockModal({
        headline: "Your 1 free trial search has been used",
        subline:
          "Unlock unlimited keyword searches, full state filters, and direct application sites.",
      });
    }
  }, [
    isPaid,
    isGuest,
    searchTrial,
    searchBlocked,
    syncAccessState,
    openUnlockModal,
  ]);

  return null;
}
