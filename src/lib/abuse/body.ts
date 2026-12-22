// Reads a JSON request body, refusing anything bigger than maxBytes.
// Our real requests are a few kilobytes at most; a huge body is either a
// mistake or abuse, and we don't want to parse it. Returns null if the body
// is too big or isn't JSON.
export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown | null> {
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
