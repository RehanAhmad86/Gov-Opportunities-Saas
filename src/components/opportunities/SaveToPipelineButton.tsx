"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import { CheckCircleIcon } from "@/components/ui/Icons";

interface SaveToPipelineButtonProps {
  opportunityId: string;
  compact?: boolean;
  locked?: boolean;
}

export default function SaveToPipelineButton({
  opportunityId,
  compact = true,
  locked = false,
}: SaveToPipelineButtonProps) {
  const router = useRouter();
  const { authResolved, isGuest, isPaid, savedOpportunityIds, markOpportunitySaved } =
    useAccessGate();
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  );
  const [errMsg, setErrMsg] = useState<string | null>(null);

  if (locked || (authResolved && (isGuest || !isPaid))) {
    return null;
  }

  const isSaved = status === "saved" || savedOpportunityIds.has(opportunityId);

  async function handleSave() {
    setStatus("saving");
    setErrMsg(null);
    try {
      const res = await fetch("/api/workspace/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId }),
      });

      if (res.status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(window.location.pathname)}`
        );
        return;
      }

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatus("error");
        setErrMsg(data.error || "Could not save program.");
        return;
      }

      markOpportunitySaved(opportunityId);
      window.dispatchEvent(new Event("fga-auth-changed"));
      setStatus("saved");
    } catch {
      setStatus("error");
      setErrMsg("Network error.");
    }
  }

  if (isSaved) {
    return (
      <Link
        href="/dashboard/pipeline"
        title="View this program in your Grant Pipeline"
        className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-emerald-100 font-semibold text-emerald-800 transition-colors hover:bg-emerald-200 ${
          compact
            ? "min-h-[36px] px-3 py-1.5 text-xs"
            : "min-h-[42px] w-full px-4 py-2 text-xs"
        }`}
      >
        <CheckCircleIcon size={13} className="shrink-0" />
        <span>In Pipeline</span>
      </Link>
    );
  }

  return (
    <div className={compact ? "inline-flex max-w-full flex-col items-start" : "w-full"}>
      <button
        type="button"
        disabled={status === "saving"}
        onClick={() => void handleSave()}
        className={`inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[#d4c1aa] bg-[#faf6f0] font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2] disabled:opacity-50 ${
          compact
            ? "min-h-[36px] px-3 py-1.5 text-xs"
            : "min-h-[42px] w-full px-4 py-2 text-xs"
        }`}
        title={errMsg || "Save to your Grant Pipeline (/dashboard/pipeline)"}
      >
        {status === "saving"
          ? "Saving..."
          : compact
            ? "+ Save"
            : "+ Save to Pipeline"}
      </button>
      {errMsg ? (
        <span className="mt-1 max-w-[14rem] text-[10px] leading-tight font-medium text-red-700">
          {errMsg}
        </span>
      ) : null}
    </div>
  );
}
