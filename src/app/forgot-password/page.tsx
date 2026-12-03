import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password — FindGovAid",
  description: "Request a one-time password reset link for your FindGovAid account.",
};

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
