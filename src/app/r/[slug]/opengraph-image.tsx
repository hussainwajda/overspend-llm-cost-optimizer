import { renderShareImage, SHARE_IMAGE_SIZE } from "@/lib/reports/shareImage";

// Link preview image for a shared report: shows its savings figure.
export const alt = "Overspend: LLM API savings report";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderShareImage(slug);
}
