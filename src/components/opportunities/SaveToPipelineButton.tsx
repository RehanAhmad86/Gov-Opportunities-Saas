"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircleIcon } from "@/components/ui/Icons";

interface SaveToPipelineButtonProps {
  opportunityId: string;
  compact?: boolean;
}

export default function SaveToPipelineButton({
  opportunityId,
  compact = true,
}: SaveToPipelineButtonProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  );
  const [errMsg, setErrMsg] = useState<string | null>(null);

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
        setErrMsg(data.error || "Quota reached.");
        return;
      }

      window.dispatchEvent(new Event("fga-auth-changed"));
      setStatus("saved");
    } catch {
      setStatus("error");
      setErrMsg("Network error.");
    }
  }

  if (status === "saved") {
    return (
      <Link
        href="/dashboard/pipeline"
        className={`inline-flex items-center justify-center gap-1 rounded-full bg-emerald-100 font-semibold text-emerald-800 ${
          compact ? "min-h-[38px] px-3 py-1.5 text-xs" : "min-h-[42px] w-full px-4 py-2 text-xs"
        }`}
      >
        <CheckCircleIcon size={13} />
        <span>In Pipeline</span>
      </Link>
    );
  }

  return (
    <div className={compact ? "inline-flex flex-col items-end" : "w-full"}>
      <button
        type="button"
        disabled={status === "saving"}
        onClick={() => void handleSave()}
        className={`inline-flex items-center justify-center rounded-full border border-[#d4c1aa] bg-[#faf6f0] font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] disabled:opacity-50 ${
          compact
            ? "min-h-[38px] px-3 py-1.5 text-xs"
            : "min-h-[42px] w-full px-4 py-2 text-xs"
        }`}
        title={errMsg || "Save program to application pipeline"}
      >
        {status === "saving" ? "Saving..." : "+ Save"}
      </button>
      {errMsg ? (
        <span className="mt-1 text-[10px] font-medium text-red-700">
          {errMsg}
        </span>
      ) : null}
    </div>
  );
}
