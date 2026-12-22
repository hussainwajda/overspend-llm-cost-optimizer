import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// Fonts come from the "geist" npm package, so they are bundled with the app
// and nothing is downloaded from Google at build time.

const description =
  "See what your LLM API workload costs today, which cheaper models would do the job, and how much you could save.";

export const metadata: Metadata = {
  // Lets Next.js turn relative links (like the Open Graph image) into full URLs.
  metadataBase: new URL(siteUrl()),
  title: "Overspend: find out how much you're overpaying for LLM APIs",
  description,
  openGraph: { siteName: "Overspend", type: "website", description },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
