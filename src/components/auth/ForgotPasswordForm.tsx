"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/Icons";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSentMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to send reset email.");
        setLoading(false);
        return;
      }

      setSentMessage(
        data.message ||
          "If an active account matches that email, a one-time reset link has been sent."
      );
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-[#1f140e]">
          Reset Your Password
        </h2>
        <p className="mt-1 text-xs text-[#594436]">
          Enter your account email and we will issue a one-time link valid for 15
          minutes.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      {sentMessage ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <CheckCircleIcon size={16} className="mt-0.5 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">{sentMessage}</p>
            <p className="text-emerald-800">
              Please check your inbox (and spam/junk folder) for your one-time
              reset link, valid for 15 minutes. Need help? Contact{" "}
              <a
                href="mailto:support@grabgrant.com"
                className="font-semibold underline underline-offset-2"
              >
                support@grabgrant.com
              </a>
              .
            </p>
          </div>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="forgot-email"
          className="block text-xs font-semibold text-[#3f2d22]"
        >
          Account Email Address
        </label>
        <input
          id="forgot-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{loading ? "Sending Link..." : "Send Reset Link"}</span>
        <ArrowRightIcon size={15} />
      </button>

      <div className="pt-1 text-center text-xs text-[#594436]">
        <Link href="/login" className="font-semibold text-[#8a572a] hover:underline">
          Back to Sign In
        </Link>
      </div>
    </form>
  );
}
