export interface ResearchDeadlineCountdown {
  label: string;
  tone: "urgent" | "active" | "forthcoming";
}

export function formatResearchRegionName(region: string): string {
  switch (region) {
    case "US":
      return "United States";
    case "EU":
      return "European Union";
    case "UK":
      return "United Kingdom";
    default:
      return region || "International";
  }
}

export function formatResearchDeadlineCountdown(
  deadlineIso: string | null | undefined,
  status: "open" | "forecasted" | "closed"
): ResearchDeadlineCountdown {
  if (status === "forecasted") {
    return { label: "Forthcoming", tone: "forthcoming" };
  }
  if (!deadlineIso) {
    return { label: "Rolling / Check Call", tone: "active" };
  }

  const deadline = new Date(deadlineIso);
  if (Number.isNaN(deadline.getTime())) {
    return { label: "Active Call", tone: "active" };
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
