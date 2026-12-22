import { renderShareImage, SHARE_IMAGE_SIZE } from "@/lib/reports/shareImage";

// Link preview for the home page.
export const alt = "Overspend: find out how much you're overpaying for LLM APIs";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderShareImage(null);
}
