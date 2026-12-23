import type { Metadata } from "next";
import { siteUrl } from "@/lib/site";
import "./globals.css";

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
      className="h-full antialiased"
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
