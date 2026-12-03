"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/Icons";

interface ResetPasswordFormProps {
  token: string;
}

export default function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!token) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[#1f140e]">
          Missing Reset Token
        </h2>
        <p className="text-sm text-[#594436]">
          Your password reset link is incomplete. Request a fresh one-time reset
          link below.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
        >
          <span>Request New Link</span>
          <ArrowRightIcon size={14} />
        </Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to reset password.");
        setLoading(false);
        return;
      }

      window.dispatchEvent(new Event("fga-auth-changed"));
      setDone(true);
      setLoading(false);
    } catch {
      setError("Network error while updating password.");
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircleIcon size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Password updated successfully.</p>
            <p className="mt-1 text-xs text-emerald-800">
              All prior active sessions were signed out for your security.
            </p>
          </div>
        </div>
        <Link
          href="/login"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2 text-sm font-semibold text-[#ffffff] hover:bg-[#9c612e]"
        >
          <span>Sign In Now</span>
          <ArrowRightIcon size={14} />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-[#1f140e]">
          Choose a New Password
        </h2>
        <p className="mt-1 text-xs text-[#594436]">
          Minimum 10 characters with uppercase, lowercase, and at least one
          number.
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

      <div>
        <label
          htmlFor="reset-pwd"
          className="block text-xs font-semibold text-[#3f2d22]"
        >
          New Password
        </label>
        <input
          id="reset-pwd"
          type="password"
          required
          minLength={10}
          maxLength={128}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
          className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="reset-pwd-confirm"
          className="block text-xs font-semibold text-[#3f2d22]"
        >
          Confirm New Password
        </label>
        <input
          id="reset-pwd-confirm"
          type="password"
          required
          minLength={10}
          maxLength={128}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{loading ? "Updating Password..." : "Update Password"}</span>
        <ArrowRightIcon size={15} />
      </button>
    </form>
  );
}
