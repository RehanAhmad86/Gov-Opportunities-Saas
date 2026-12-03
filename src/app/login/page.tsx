import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { sanitizeNextPath } from "@/lib/auth/safe-redirect";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign In — FindGovAid",
  description:
    "Sign in to your FindGovAid account with your email address or phone number.",
};

async function LoginBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const nextPath = sanitizeNextPath(sp.next, "/account");
  const session = await getCurrentUser();
  if (session) {
    redirect(nextPath);
  }
  return <LoginForm nextPath={nextPath} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthShell
      badge="Protected Member Sign-In"
      title="Welcome back to your benefits workspace."
      subtitle="Sign in with your email address or phone number to view your account, saved tools, and direct official links."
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
