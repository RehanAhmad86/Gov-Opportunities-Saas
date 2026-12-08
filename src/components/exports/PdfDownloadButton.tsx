"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldCheckIcon } from "@/components/ui/Icons";

interface PdfDownloadButtonProps {
  endpointUrl: string;
  label: string;
  loadingLabel?: string;
  variant?: "primary" | "secondary" | "outline";
  fullWidth?: boolean;
  disabled?: boolean;
  onSuccess?: () => void;
  onErrorMsg?: (message: string | null) => void;
}

function parseFilenameFromHeader(header: string | null): string {
  if (!header) return "grabgrant-export.pdf";
  const match = header.match(/filename="?([^"]+)"?/i);
  return match?.[1] || "grabgrant-export.pdf";
}

export default function PdfDownloadButton({
  endpointUrl,
  label,
  loadingLabel = "Generating PDF...",
  variant = "outline",
  fullWidth = false,
  disabled = false,
  onSuccess,
  onErrorMsg,
}: PdfDownloadButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);

  async function handleDownload() {
    if (disabled || busy) return;
    setBusy(true);
    setInlineError(null);
    setNeedsUpgrade(false);
    onErrorMsg?.(null);

    try {
      const res = await fetch(endpointUrl, { method: "GET" });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        let msg = "Unable to generate PDF.";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) msg = errJson.error;
        } catch {
          // ignore parse error
        }
        setInlineError(msg);
        setNeedsUpgrade(res.status === 403);
        onErrorMsg?.(msg);
        return;
      }

      const blob = await res.blob();
      const filename = parseFilenameFromHeader(
        res.headers.get("content-disposition")
      );
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);

      window.dispatchEvent(new Event("fga-auth-changed"));
      onSuccess?.();
    } catch {
      const msg = "Network error while generating PDF.";
      setInlineError(msg);
      onErrorMsg?.(msg);
    } finally {
      setBusy(false);
    }
  }

  const baseClass =
    variant === "primary"
      ? "bg-[#b3743c] text-[#ffffff] hover:bg-[#9c612e]"
      : variant === "secondary"
        ? "bg-[#231710] text-[#fbf7f2] hover:bg-[#3c291d]"
        : "border border-[#d6c5af] bg-[#faf6f0] text-[#3f2d22] hover:border-[#b3743c]";

  return (
    <div className={fullWidth ? "w-full" : "inline-flex flex-col"}>
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => void handleDownload()}
        className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${baseClass} ${
          fullWidth ? "w-full" : ""
        }`}
      >
        <ShieldCheckIcon size={13} className="shrink-0" />
        <span>{busy ? loadingLabel : label}</span>
      </button>

      {inlineError && !onErrorMsg ? (
        <div
          role="alert"
          className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900"
        >
          <span>{inlineError} </span>
          {needsUpgrade ? (
            <Link
              href="/grants/pricing"
              className="font-semibold text-[#8a572a] underline"
            >
              View Plans →
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
