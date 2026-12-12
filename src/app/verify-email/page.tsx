import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import VerifyEmailPanel from "@/components/auth/VerifyEmailPanel";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Verify Email",
  description: "Verify your email address on GrabGrant.",
});

async function VerifyBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const rawToken = Array.isArray(sp.token) ? sp.token[0] : sp.token;
  return <VerifyEmailPanel token={rawToken ?? ""} />;
}

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthShell
      badge="Email Verification"
      title="Confirm your email address."
      subtitle="Email verification enables grant alert digests, renewal reminders, and fast password recovery."
    >
      <Suspense
        fallback={
          <div className="h-44 animate-pulse rounded-xl bg-[#faf6f0]" />
        }
      >
        <VerifyBody searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
