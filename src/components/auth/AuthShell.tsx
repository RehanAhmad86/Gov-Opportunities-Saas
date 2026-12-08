import type { ReactNode } from "react";
import SiteHeader from "@/components/layout/SiteHeader";
import { ShieldCheckIcon } from "@/components/ui/Icons";

interface AuthShellProps {
  badge: string;
  title: string;
  subtitle: string;
  wide?: boolean;
  children: ReactNode;
}

export default function AuthShell({
  badge,
  title,
  subtitle,
  wide = false,
  children,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <main className="mx-auto flex w-full flex-1 items-center justify-center px-4 py-4 sm:px-6 sm:py-5">
        <div className={`w-full space-y-2.5 ${wide ? "max-w-xl" : "max-w-md"}`}>
          <div className="overflow-hidden rounded-2xl border border-[#e4d8c8] bg-[#ffffff] shadow-md">
            {/* Compact Top Accent Banner — eliminates empty side voids */}
            <div className="bg-gradient-to-r from-[#231710] to-[#3a2518] px-5 py-3.5 text-[#fbf7f2] sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#2f2016] px-2.5 py-0.5 text-[11px] font-medium text-[#e7ba8c]">
                  <ShieldCheckIcon size={11} />
                  <span>{badge}</span>
                </span>
                <span className="hidden text-[11px] text-[#decbb7] sm:inline">
                  All Categories · 50 States · Direct .gov Links
                </span>
              </div>

              <h1 className="mt-2 text-lg font-semibold tracking-tight text-[#fbf7f2] sm:text-xl">
                {title}
              </h1>
              <p className="mt-0.5 text-xs leading-relaxed text-[#decbb7]">
                {subtitle}
              </p>
            </div>

            {/* Clean Centered Form Body */}
            <div className="p-5 sm:px-6 sm:py-5">{children}</div>
          </div>

          <p className="text-center text-[11px] text-[#6e5a49]">
            We never ask for SSNs or .gov portal passwords. Official applications are always filed on government sites.
          </p>
        </div>
      </main>
    </div>
  );
}
