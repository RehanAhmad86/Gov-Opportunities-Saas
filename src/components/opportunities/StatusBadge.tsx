import { CAT01_STATUS_META } from "@/config/categories/cat01-meta";
import type { OpportunityStatus } from "@/types/ingestion";

interface StatusBadgeProps {
  status: OpportunityStatus;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const meta = CAT01_STATUS_META[status] ?? CAT01_STATUS_META.ongoing;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          status === "open"
            ? "bg-emerald-600"
            : status === "ongoing"
              ? "bg-teal-600"
              : status === "upcoming"
                ? "bg-sky-600"
                : status === "waitlist_closed"
                  ? "bg-amber-600"
                  : "bg-[#764827]"
        }`}
      />
      <span>{meta.label}</span>
    </span>
  );
}
