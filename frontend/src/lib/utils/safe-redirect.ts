export const DEFAULT_AFTER_LOGIN = "/reservations";

/**
 * Returns `target` if it is a path on this site ("/reservations?page=2"),
 * `fallback` otherwise. Keeps a crafted ?next=https://evil.example (or
 * //evil.example, /\evil.example...) from turning the login page into an open
 * redirect.
 */
export function safeRedirect(target: string | null | undefined, fallback = DEFAULT_AFTER_LOGIN): string {
  if (!target || !target.startsWith("/") || target.includes("\\") || hasControlCharacters(target)) {
    return fallback;
  }

  try {
    const base = "http://same-site.invalid";
    const url = new URL(target, base);

    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}

function hasControlCharacters(value: string): boolean {
  return [...value].some((char) => char.charCodeAt(0) < 0x20 || char.charCodeAt(0) === 0x7f);
}
