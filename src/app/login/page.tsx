import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { appendReturnToQuery, isAuthUserPaid } from "@/lib/auth/plan-status";
import { sanitizeNextPath } from "@/lib/auth/safe-redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Sign In",
  description:
    "Sign in to your GrabGrant account with your email address or phone number.",
});

async function LoginBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const nextPath = sanitizeNextPath(sp.next, "/account");
  const returnToRaw = Array.isArray(sp.returnTo) ? sp.returnTo[0] : sp.returnTo;
  const returnTo = returnToRaw ? sanitizeNextPath(returnToRaw, "") : "";
  const session = await getCurrentUser();
  if (session) {
    if (isAuthUserPaid(session.user) && (nextPath.startsWith("/grants/pricing") || nextPath.startsWith("/pricing"))) {
      redirect(returnTo || "/dashboard");
    }
    redirect(appendReturnToQuery(nextPath, returnTo));
  }
  return <LoginForm nextPath={nextPath} returnTo={returnTo || undefined} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthShell
      badge="Member Sign-In"
      title="Welcome back to GrabGrant."
      subtitle="Sign in with your email or phone to view your saved pipeline, eligibility checks, and alert settings."
    >
      <Suspense
        fallback={
          <div className="h-72 animate-pulse rounded-xl bg-[#faf6f0]" />
        }
      >
        <LoginBody searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
