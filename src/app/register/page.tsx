import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import RegisterForm from "@/components/auth/RegisterForm";
import { sanitizeNextPath } from "@/lib/auth/safe-redirect";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Create Account — FindGovAid",
  description:
    "Sign up for a free FindGovAid account with your email or phone number to prepare eligibility checks, grant alerts, and checklists.",
};

async function RegisterBody({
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
  return <RegisterForm nextPath={nextPath} />;
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthShell
      badge="Manual First-Party Signup"
      title="Save your aid plan & eligibility tools."
      subtitle="Create a private FindGovAid account using your name, email or US phone, and a strong password—zero third-party social logins."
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
