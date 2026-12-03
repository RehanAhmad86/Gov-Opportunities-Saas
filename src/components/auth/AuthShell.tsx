import type { ReactNode } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/Icons";

interface AuthShellProps {
  badge: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthShell({
  badge,
  title,
  subtitle,
  children,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Context & Trust Column */}
          <div className="rounded-2xl bg-[#231710] p-6 text-[#fbf7f2] sm:p-8 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#2f2016] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>{badge}</span>
            </div>

            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#decbb7]">
              {subtitle}
            </p>

            <ul className="mt-6 space-y-3 border-t border-[#442e20] pt-5 text-xs text-[#decbb7] sm:text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircleIcon
                  size={15}
                  className="mt-0.5 shrink-0 text-[#e7ba8c]"
                />
                <span>
                  <strong className="text-[#fbf7f2]">First-party private sign-in:</strong>{" "}
                  email or phone + password stored securely with salted hashing.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircleIcon
                  size={15}
                  className="mt-0.5 shrink-0 text-[#e7ba8c]"
                />
                <span>
                  <strong className="text-[#fbf7f2]">Zero raw PII required:</strong>{" "}
                  we never ask for SSNs, tax return PDFs, or `.gov` portal passwords.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircleIcon
                  size={15}
                  className="mt-0.5 shrink-0 text-[#e7ba8c]"
                />
                <span>
                  <strong className="text-[#fbf7f2]">Direct .gov routing:</strong>{" "}
                  estimates &amp; checklists pair cleanly with official agency applications.
                </span>
              </li>
            </ul>
          </div>

          {/* Right Form Container */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 shadow-xs sm:p-8 lg:col-span-7">
            {children}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
