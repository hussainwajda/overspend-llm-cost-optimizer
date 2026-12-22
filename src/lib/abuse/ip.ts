import { createHash } from "node:crypto";

// The visitor's IP, from the headers Vercel (and most proxies) set.
// x-forwarded-for can hold a chain "client, proxy1, proxy2": the first is the client.
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip")?.trim() || "unknown";
}

// We never store raw IPs. A salted SHA-256 hash is enough to count requests
// per visitor, and can't be turned back into the address without the salt.
export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

// Shortcut used by every API route: the salted hash of this request's IP.
export function requestIpHash(request: Request, salt: string): string {
  return hashIp(clientIp(request.headers), salt);
}
