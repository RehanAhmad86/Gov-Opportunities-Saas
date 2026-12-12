import type { Metadata } from "next";
import { PRIVATE_NOINDEX_ROBOTS } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  robots: PRIVATE_NOINDEX_ROBOTS,
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
