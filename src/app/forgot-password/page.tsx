import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Forgot Password",
  description:
    "Request a one-time password reset link for your GrabGrant account.",
});

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      badge="Account Recovery"
      title="Recover access securely."
      subtitle="We send single-use, 15-minute reset links and invalidate all prior device sessions once your password is updated."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
