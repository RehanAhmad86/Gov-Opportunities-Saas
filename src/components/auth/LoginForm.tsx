"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/Icons";

interface LoginFormProps {
  nextPath: string;
}

export default function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid email/phone or password.");
        setLoading(false);
        return;
      }

      window.dispatchEvent(new Event("fga-auth-changed"));
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-[#1f140e]">
          Sign In to FindGovAid
        </h2>
        <p className="mt-1 text-xs text-[#594436]">
          New here?{" "}
          <Link
            href={`/register${nextPath !== "/account" ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
            className="font-semibold text-[#8a572a] hover:underline"
          >
            Create an account
          </Link>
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
          className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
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
            className="w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 pr-16 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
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
          className="h-4 w-4 rounded border-[#cbb8a0] text-[#b3743c] focus:ring-[#b3743c]"
        />
        <span>Keep me signed in on this device for 30 days</span>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{loading ? "Signing In..." : "Sign In"}</span>
        <ArrowRightIcon size={15} />
      </button>
    </form>
  );
}
