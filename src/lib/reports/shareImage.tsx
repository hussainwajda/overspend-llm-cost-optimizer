import { ImageResponse } from "next/og";
import { buildReport } from "@/lib/engine/optimize";
import { formatUSD } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import { loadSharedReport } from "./load";

// The picture shown when a report link is pasted into X, LinkedIn, Slack, etc.
// 1200 x 630 is the size every network expects. Drawn with ImageResponse,
// which only supports flexbox layout, so every box is display: flex.

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

export async function renderShareImage(slug: string | null): Promise<ImageResponse> {
  const saved = slug ? await loadSharedReport(slug).catch(() => null) : null;
  const report = saved ? buildReport(saved.lines) : null;
  const host = siteUrl().replace(/^https?:\/\//, "");

  let eyebrow = "Free LLM cost check";
  let headline = "Find out how much you're overpaying for LLM APIs";
  let detail = "Cheaper models, prompt caching, batch pricing and routing, priced from official pages.";

  if (report && report.category === "low") {
    eyebrow = "This LLM setup is";
    headline = "Already spending well";
    detail = "No cheaper model meets the quality it needs.";
  } else if (report) {
    eyebrow = "This LLM setup could save";
    headline = `${formatUSD(report.annualSavings)} a year`;
    detail = `${formatUSD(report.currentMonthly)}/mo today, ${formatUSD(report.optimisedMonthly)}/mo optimised`;
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#0a0a0a",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, fontWeight: 700, letterSpacing: 4, color: "#34d399" }}>
          OVERSPEND
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 40, color: "#d4d4d4" }}>{eyebrow}</div>
          <div
            style={{
              display: "flex",
              fontSize: headline.length > 22 ? 72 : 112,
              fontWeight: 700,
              lineHeight: 1.05,
              marginTop: 12,
            }}
          >
            {headline}
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "#a3a3a3", marginTop: 24 }}>{detail}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 26, color: "#a3a3a3" }}>
          <div style={{ display: "flex" }}>Check your own stack free at {host}</div>
          <div style={{ display: "flex", width: 120, height: 10, background: "#34d399", borderRadius: 5 }} />
        </div>
      </div>
    ),
    SHARE_IMAGE_SIZE,
  );
}
