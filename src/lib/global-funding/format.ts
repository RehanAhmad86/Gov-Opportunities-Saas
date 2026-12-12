export interface GlobalFundingDeadlineCountdown {
  label: string;
  tone: "urgent" | "active" | "pipeline";
}

export function formatGlobalFundingCountdown(
  deadlineIso: string | null | undefined,
  status: "open" | "pipeline" | "closed"
): GlobalFundingDeadlineCountdown {
  if (status === "pipeline") {
    return { label: "Pipeline / Upcoming", tone: "pipeline" };
  }
  if (!deadlineIso) {
    return { label: "Active Implementation", tone: "active" };
  }

  const deadline = new Date(deadlineIso);
  if (Number.isNaN(deadline.getTime())) {
    return { label: "Active Notice", tone: "active" };
  }

  const now = new Date();
  const todayUtcMs = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const targetUtcMs = Date.UTC(
    deadline.getUTCFullYear(),
    deadline.getUTCMonth(),
    deadline.getUTCDate()
  );
  const diffDays = Math.round((targetUtcMs - todayUtcMs) / 86_400_000);

  if (diffDays <= 0) {
    return { label: "Due today", tone: "urgent" };
  }
  if (diffDays === 1) {
    return { label: "1 day left", tone: "urgent" };
  }
  if (diffDays <= 14) {
    return { label: `${diffDays} days left`, tone: "urgent" };
  }
  return { label: `${diffDays} days left`, tone: "active" };
}
