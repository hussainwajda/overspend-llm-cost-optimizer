// The random id in a share URL, e.g. /r/Xk3p_9QmZ2aB.
// 12 characters from a 64-letter alphabet = 72 random bits: far too many to
// guess or list one by one. Uses the Web Crypto API, which both Node and
// browsers have, so this file works on either side.

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export const SLUG_LENGTH = 12;
export const SLUG_PATTERN = /^[A-Za-z0-9_-]{12}$/;

export function newSlug(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(SLUG_LENGTH));
  // 256 is an exact multiple of 64, so "byte & 63" picks every letter equally often.
  return Array.from(bytes, (byte) => ALPHABET[byte & 63]).join("");
}

export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}
