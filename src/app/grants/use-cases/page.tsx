import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import {
  ArrowRightIcon,
  BriefcaseIcon,
  ChevronLeftIcon,
  LayersIcon,
  LifeBuoyIcon,
  MedalStarIcon,
  SeniorClockIcon,
  ShieldCheckIcon,
  StorefrontIcon,
  UsersFamilyIcon,
} from "@/components/ui/Icons";
import { USE_CASE_PLAYBOOKS } from "@/config/use-cases/use-case-playbooks";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/grants/use-cases",
  title: "Grant & Aid Guides by Household or Organization",
  description:
    "Step-by-step US grant and assistance guides for families, students, seniors, veterans, small businesses, nonprofits, and disaster survivors.",
});

const ROLE_ICONS = {
  "families-and-households": UsersFamilyIcon,
  "students-and-job-seekers": BriefcaseIcon,
  "seniors-and-retirees": SeniorClockIcon,
  "veterans-and-disability": MedalStarIcon,
  "business-and-nonprofits": StorefrontIcon,
  "disaster-recovery": LifeBuoyIcon,
} as const;

export default function UseCasesIndexPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: "/grants/use-cases",
          name: "Grant & Aid Guides by Household or Organization",
          description:
            "Step-by-step US grant and assistance guides for families, students, seniors, veterans, small businesses, nonprofits, and disaster survivors.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Use-Case Guides", pathname: "/grants/use-cases" },
          ],
        })}
      />
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#b3743c] opacity-20 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>Back to GrabGrant Home</span>
            </Link>
            <Link
              href="/grants/finder"
              className="font-medium text-[#e7ba8c] hover:underline"
            >
              Open Aid &amp; Grant Matcher →
            </Link>
          </div>

          <div className="mt-5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <LayersIcon size={13} />
              <span>Guided Multi-Program Playbooks</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Use-Case Playbooks
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Pick the household, student, veteran, organizational, or emergency track
              that matches your situation to inspect live matched programs, required
              document checklists, federal readiness timelines, and local intake hubs.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {USE_CASE_PLAYBOOKS.map((playbook) => {
            const IconComp =
              ROLE_ICONS[playbook.slug as keyof typeof ROLE_ICONS] ??
              UsersFamilyIcon;
            return (
              <Link
                key={playbook.slug}
                href={`/grants/use-cases/${playbook.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#b3743c] hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f7efe3] text-[#8a572a] transition-colors group-hover:bg-[#b3743c] group-hover:text-[#ffffff]">
                      <IconComp size={20} />
                    </span>
                    {playbook.complianceTrack ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#b3743c]/40 bg-[#f7efe3] px-2.5 py-0.5 text-[11px] font-semibold text-[#8a572a]">
                        <ShieldCheckIcon size={12} />
                        Track B UEI Guide
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-[#241811] group-hover:text-[#8a572a]">
                    {playbook.title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#8a572a]">
                    {playbook.subtitle}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#5c4a3d]">
                    {playbook.heroSummary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#e4d8c8] pt-3.5 text-xs font-semibold text-[#8a572a]">
                  <span>Open Playbook &amp; Live Matches</span>
                  <ArrowRightIcon
                    size={14}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
