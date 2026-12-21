import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

// Fonts come from the "geist" npm package, so they are bundled with the app
// and nothing is downloaded from Google at build time.

export const metadata: Metadata = {
  title: "Overspend: find out how much you're overpaying for LLM APIs",
  description:
    "See what your LLM API workload costs today, which cheaper models would do the job, and how much you could save.",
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
