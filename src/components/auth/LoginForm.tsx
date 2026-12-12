"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { appendReturnToQuery, isAuthUserPaid } from "@/lib/auth/plan-status";
import type { AuthUserDTO } from "@/types/auth";

interface LoginFormProps {
  nextPath: string;
  returnTo?: string;
}

export default function LoginForm({ nextPath, returnTo }: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const registerParams = new URLSearchParams();
  if (nextPath && nextPath !== "/account") registerParams.set("next", nextPath);
  if (returnTo) registerParams.set("returnTo", returnTo);
  const registerQuery = registerParams.toString();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        user?: AuthUserDTO;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid email/phone or password.");
        setLoading(false);
        return;
      }

      window.dispatchEvent(new Event("fga-auth-changed"));

      const isPaid = isAuthUserPaid(data.user ?? null);
      let destination = appendReturnToQuery(nextPath, returnTo);

      // Paid users signing in via a /pricing prompt shouldn't be sent to /pricing;
      // route them back to their returnTo program or straight to /dashboard.
      if (isPaid && (nextPath.startsWith("/grants/pricing") || nextPath.startsWith("/pricing"))) {
        destination =
          returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
            ? returnTo
            : "/dashboard";
      }

      router.push(destination);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-[#1f140e] sm:text-xl">
          Sign In to Your Account
        </h2>
        <p className="text-xs text-[#594436]">
          New here?{" "}
          <Link
            href={`/register${registerQuery ? `?${registerQuery}` : ""}`}
            className="font-semibold text-[#8a572a] hover:underline"
          >
            Create account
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

      <div>
        <label
          htmlFor="login-identifier"
          className="block text-xs font-semibold text-[#3f2d22]"
        >
          Email Address or Phone Number
        </label>
        <input
          id="login-identifier"
          type="text"
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="you@example.com or (512) 555-0199"
          autoComplete="username"
          className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:bg-[#ffffff] focus:outline-none"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#8a572a] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative mt-1">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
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

      <label className="flex items-center gap-2 text-xs text-[#3f2d22]">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="h-3.5 w-3.5 rounded border-[#cbb8a0] text-[#b3743c] focus:ring-[#b3743c]"
        />
        <span>Keep me signed in for 30 days</span>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{loading ? "Signing In..." : "Sign In"}</span>
        <ArrowRightIcon size={15} />
      </button>
    </form>
  );
}
