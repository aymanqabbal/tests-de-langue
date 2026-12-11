/**
 * Full page load, used when the session changes (login, logout, expiry): the
 * server renders the next page with the new cookie, and no client state from
 * the previous session survives.
 */
export function hardNavigate(url: string): void {
  window.location.assign(url);
}
