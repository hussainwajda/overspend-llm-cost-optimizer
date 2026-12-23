// Reads a JSON request body, refusing anything bigger than maxBytes.
// Our real requests are a few kilobytes at most; a huge body is either a
// mistake or abuse, and we don't want to parse it. Returns null if the body
// is too big, isn't JSON, or isn't sent as JSON.
//
// Why the Content-Type check: a page on another site can't send
// "application/json" to us without the browser first asking our permission
// (a CORS preflight), which we never give. Without the check, a hostile page
// could make every visitor's browser post to our APIs, spreading the requests
// across many IPs and around the per-IP limits.
export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown | null> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return null;

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return null;

  const text = await request.text().catch(() => "");
  if (text.length > maxBytes) return null; // content-length can be missing or wrong

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
