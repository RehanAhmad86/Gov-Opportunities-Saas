"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { appendReturnToQuery } from "@/lib/auth/plan-status";

interface RegisterFormProps {
  nextPath: string;
  returnTo?: string;
}

export default function RegisterForm({ nextPath, returnTo }: RegisterFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginParams = new URLSearchParams();
  if (nextPath && nextPath !== "/account") loginParams.set("next", nextPath);
  if (returnTo) loginParams.set("returnTo", returnTo);
  const loginQuery = loginParams.toString();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const timezone =
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : "America/New_York";

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim() || undefined,
          email: email.trim(),
          timezone,
          password,
          acceptTerms,
          marketingOptIn,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to create account.");
        setLoading(false);
        return;
      }

      window.dispatchEvent(new Event("fga-auth-changed"));
      router.push(appendReturnToQuery(nextPath, returnTo));
      router.refresh();
    } catch {
      setError("Network error while creating your account. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-[#1f140e] sm:text-lg">
          Create Free Account
        </h2>
        <p className="text-xs text-[#594436]">
          Have an account?{" "}
          <Link
            href={`/login${loginQuery ? `?${loginQuery}` : ""}`}
            className="font-semibold text-[#8a572a] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      <div className="space-y-2.5">
        <div>
          <label
            htmlFor="reg-email"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Email Address <span className="text-red-700">*</span>
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Password <span className="text-red-700">*</span>
          </label>
          <div className="relative mt-1">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              required
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Choose any password"
              autoComplete="new-password"
              className="h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 pr-14 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8a572a] hover:underline"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-name"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Full Name <span className="font-normal text-[#6e5a49]">(Optional)</span>
          </label>
          <input
            id="reg-name"
            type="text"
            maxLength={80}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your name (or add later in Profile)"
            autoComplete="name"
            className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs text-[#3f2d22]">
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            required
            checked={acceptTerms}
            onChange={(e) => setAcceptTerms(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#cbb8a0] text-[#b3743c] focus:ring-[#b3743c]"
          />
          <span className="leading-snug">
            I understand GrabGrant is a discovery platform linking to official sites, not a government broker. <span className="text-red-700">*</span>
          </span>
        </label>

        <label className="flex items-center gap-2 text-[#594436]">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="h-3.5 w-3.5 shrink-0 rounded border-[#cbb8a0] text-[#b3743c] focus:ring-[#b3743c]"
          />
          <span>Email me about new grants and deadline reminders</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{loading ? "Creating Account..." : "Create Free Account & View Plans"}</span>
        <ArrowRightIcon size={15} />
      </button>

      <p className="text-center text-[11px] text-[#6e5a49]">
        Add your phone number or home state anytime inside your Profile page.
      </p>
    </form>
  );
}
