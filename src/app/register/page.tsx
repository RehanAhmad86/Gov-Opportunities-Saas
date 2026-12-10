import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import RegisterForm from "@/components/auth/RegisterForm";
import { appendReturnToQuery } from "@/lib/auth/plan-status";
import { sanitizeNextPath } from "@/lib/auth/safe-redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Create Account",
  description:
    "Sign up for a free GrabGrant account with your email or phone number to prepare eligibility checks, grant alerts, and checklists.",
});

async function RegisterBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const nextPath = sanitizeNextPath(sp.next, "/grants/pricing?welcome=1");
  const returnToRaw = Array.isArray(sp.returnTo) ? sp.returnTo[0] : sp.returnTo;
  const returnTo = returnToRaw ? sanitizeNextPath(returnToRaw, "") : "";
  const session = await getCurrentUser();
  if (session) {
    redirect(appendReturnToQuery(nextPath, returnTo));
  }
  return <RegisterForm nextPath={nextPath} returnTo={returnTo || undefined} />;
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthShell
      badge="Free Account"
      title="Track applications, save checks & manage alerts."
      subtitle="Public program browsing is free. Create an account in seconds for calculators, saved alerts, and pipeline tools."
    >
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-xl bg-[#faf6f0]" />
        }
      >
        <RegisterBody searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
