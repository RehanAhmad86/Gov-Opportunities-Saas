import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Reset Password",
  description: "Choose a new password for your GrabGrant account.",
});

async function ResetBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const rawToken = Array.isArray(sp.token) ? sp.token[0] : sp.token;
  return <ResetPasswordForm token={rawToken ?? ""} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthShell
      badge="Password Update"
      title="Set a strong new password."
      subtitle="Updating your password clears any login lockouts and automatically revokes prior device sessions."
    >
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-[#faf6f0]" />
        }
      >
        <ResetBody searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
