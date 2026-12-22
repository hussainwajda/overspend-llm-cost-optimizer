// The public address of the site, used in share links, emails and Open Graph
// images. Set NEXT_PUBLIC_SITE_URL in production. If it's missing on Vercel,
// we fall back to the project's production domain, which Vercel provides.
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;

  return "http://localhost:3000";
}

export function reportUrl(slug: string): string {
  return `${siteUrl()}/r/${slug}`;
}
