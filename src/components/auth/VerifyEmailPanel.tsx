"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/Icons";

interface VerifyEmailPanelProps {
  token: string;
}

export default function VerifyEmailPanel({ token }: VerifyEmailPanelProps) {
  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    token ? "verifying" : "error"
  );
  const [message, setMessage] = useState(
    token
      ? "Verifying your email link..."
      : "No verification token found in the link."
  );

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          email?: string;
          message?: string;
          error?: string;
        };
        if (cancelled) return;

        if (res.ok && data.ok) {
          window.dispatchEvent(new Event("fga-auth-changed"));
          setStatus("success");
          setMessage(
            data.email
              ? `${data.email} has been verified cleanly.`
              : data.message || "Email verified successfully."
          );
        } else {
          setStatus("error");
          setMessage(data.error || "Invalid or expired verification link.");
        }
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Network error while verifying email.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-[#1f140e]">
        Email Verification
      </h2>

      {status === "verifying" ? (
        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4 text-sm text-[#594436]">
          {message}
        </div>
      ) : status === "success" ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircleIcon size={18} className="mt-0.5 shrink-0" />
          <p className="font-medium">{message}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {message}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Link
          href="/account"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
        >
          <span>Go to Account Overview</span>
          <ArrowRightIcon size={14} />
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#cbb8a0] px-5 py-2 text-xs font-semibold text-[#3f2d22] hover:bg-[#faf6f0]"
        >
          <span>Sign In</span>
        </Link>
      </div>
    </div>
  );
}
