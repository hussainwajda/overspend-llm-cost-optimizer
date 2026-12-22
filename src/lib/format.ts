const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const centsDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// $12,345 for big amounts, $12.34 for small ones (cents matter there).
export function formatUSD(amount: number): string {
  return Math.abs(amount) >= 100 ? wholeDollars.format(amount) : centsDollars.format(amount);
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

// Share of a total, for chart labels: "<1%" instead of a misleading "0%"
// when something small but real is there.
export function formatShare(fraction: number): string {
  if (fraction > 0 && fraction < 0.01) return "<1%";
  return formatPercent(fraction);
}
