import Link from "next/link";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CalendarIcon,
  CheckCircleIcon,
  CompassIcon,
  FileListIcon,
  LayersIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import {
  PLATFORM_SERVICES,
  type PlatformServiceItem,
} from "@/config/platform/services-catalog";

function ServiceIcon({ iconKey }: { iconKey: PlatformServiceItem["iconKey"] }) {
  switch (iconKey) {
    case "search":
      return <SearchIcon size={17} />;
    case "calculator":
      return <CalculatorIcon size={17} />;
    case "pipeline":
      return <LayersIcon size={17} />;
    case "pdf":
      return <FileListIcon size={17} />;
    case "stacking":
      return <ShieldCheckIcon size={17} />;
    case "calendar":
      return <CalendarIcon size={17} />;
    case "local":
      return <MapPinIcon size={17} />;
    case "request":
      return <CompassIcon size={17} />;
  }
}

export default function PlatformBenefitsSection() {
  return (
    <section
      id="services-benefits"
      aria-labelledby="services-benefits-heading"
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#ffffff] px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              Services &amp; Member Benefits
            </p>
            <h2
              id="services-benefits-heading"
              className="mt-1 text-xl font-semibold tracking-tight text-[#1f140e] sm:text-2xl lg:text-[28px]"
            >
              Everything you need to find, track, and apply cleanly.
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#594436] sm:text-sm">
              Every public grant and official portal is free to view. Upgrade for
              saved application tracking, deadline alerts, higher calculator limits, and printable PDFs.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/benefits"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#cbb8a0] bg-[#faf6f0] px-4 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2]"
            >
              <span>See All Benefits</span>
              <ArrowRightIcon size={13} />
            </Link>
            <Link
              href="/grants/pricing"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
            >
              <span>View Paid Plans</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </div>

        {/* 8-Card Services Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_SERVICES.map((service) => (
            <div
              key={service.id}
              className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-4 transition-colors hover:border-[#b3743c] hover:bg-[#ffffff]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#ffffff] text-[#5c371d] ring-1 ring-[#e4d8c8]">
                  <ServiceIcon iconKey={service.iconKey} />
                </span>
                <span className="rounded-full border border-[#e4d8c8] bg-[#ffffff] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#764827]">
                  {service.tierLabel}
                </span>
              </div>

              <h3 className="mt-3 text-sm font-semibold text-[#1f140e] sm:text-[15px]">
                {service.title}
              </h3>

              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#594436]">
                {service.summary}
              </p>

              <Link
                href={service.href}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
              >
                <span>{service.ctaLabel}</span>
                <ArrowRightIcon size={12} />
              </Link>
            </div>
          ))}
        </div>

        {/* Paid Membership Teaser Bar */}
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] p-5 text-[#fbf7f2] lg:flex-row lg:items-center">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#e7ba8c]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={13} className="shrink-0" />
                <span>Basic $19/mo</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={13} className="shrink-0" />
                <span>Professional $29/mo</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon size={13} className="shrink-0" />
                <span>Premium $49/mo</span>
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#fbf7f2]">
              Upgrade for Grant Pipeline tracking, higher calculator quotas, PDF exports,
              deadline alerts, and custom research requests.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href="/benefits"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#6e4b31] bg-[#2f2016] px-4 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
            >
              <span>See All Benefits</span>
            </Link>
            <Link
              href="/grants/pricing"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
            >
              <span>Compare Plans</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
