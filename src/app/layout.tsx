import type { Metadata } from "next";
import localFont from "next/font/local";
import { AccessGateProvider } from "@/components/auth/AccessGateContext";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/geist-latin.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-geist-sans",
  fallback: ["system-ui", "-apple-system", "sans-serif"],
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-geist-mono",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

export const metadata: Metadata = {
  title: "GrabGrant — US Government Benefits, Grants & Community Programmes",
  description:
    "Structured discovery across public assistance, grant, housing, healthcare, energy, education, business, senior, and veteran categories across Federal, State, and County/City levels.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#faf6f0] text-[#1f140e]">
        <AccessGateProvider>{children}</AccessGateProvider>
      </body>
    </html>
  );
}
