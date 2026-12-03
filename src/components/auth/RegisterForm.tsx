"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";

interface RegisterFormProps {
  nextPath: string;
}

export default function RegisterForm({ nextPath }: RegisterFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [homeState, setHomeState] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          fullName,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          homeState: homeState || undefined,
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
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Network error while creating your account. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-[#1f140e]">
          Create Your FindGovAid Account
        </h2>
        <p className="mt-1 text-xs text-[#594436]">
          Already registered?{" "}
          <Link
            href={`/login${nextPath !== "/account" ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
            className="font-semibold text-[#8a572a] hover:underline"
          >
            Sign in here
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="reg-name"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Full Name <span className="text-red-700">*</span>
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Jordan Taylor"
            autoComplete="name"
            className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Email Address
          </label>
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-[#594436]">
            Recommended for deadline alerts &amp; password recovery.
          </p>
        </div>

        <div>
          <label
            htmlFor="reg-phone"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Phone Number (Optional if Email given)
          </label>
          <input
            id="reg-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(512) 555-0199"
            autoComplete="tel"
            className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-[#594436]">
            Can be used as your sign-in identifier.
          </p>
        </div>

        <div>
          <label
            htmlFor="reg-state"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Home State / DC (Optional)
          </label>
          <select
            id="reg-state"
            value={homeState}
            onChange={(e) => setHomeState(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2.5 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
          >
            <option value="">Select state later</option>
            {US_STATES_AND_DC.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name} ({st.code})
              </option>
            ))}
          </select>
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
              minLength={10}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 10 chars, upper, lower & number"
              autoComplete="new-password"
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
      </div>

      <div className="space-y-2.5 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5 text-xs text-[#3f2d22]">
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            required
            checked={acceptTerms}
            onChange={(e) => setAcceptTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-[#cbb8a0] text-[#b3743c] focus:ring-[#b3743c]"
          />
          <span>
            I acknowledge that FindGovAid provides public program discovery,
            pre-screening estimates, and direct official links—it is not a
            government agency or fee-charging filing broker.{" "}
            <span className="text-red-700">*</span>
          </span>
        </label>

        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-[#cbb8a0] text-[#b3743c] focus:ring-[#b3743c]"
          />
          <span className="text-[#594436]">
            Optional: notify me about new platform calculators and coverage
            updates.
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{loading ? "Creating Account..." : "Create Free Account"}</span>
        <ArrowRightIcon size={15} />
      </button>
    </form>
  );
}
