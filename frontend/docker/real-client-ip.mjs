// Preloaded with NODE_OPTIONS (see the Dockerfile). The API throttles logins
// by the client's IP, which this server sends it in X-Forwarded-For. Next.js
// keeps any X-Forwarded-For the client sends, so the header is replaced with
// the one address to believe before Next.js reads the request:
// - REVERSE_PROXY_COUNT=0 (the default): browsers connect to this server, the
//   client is the address of the connection.
// - REVERSE_PROXY_COUNT=n: n reverse proxies (Caddy, nginx, a load balancer)
//   stand in front, each adding the address it got the request from at the
//   end of the header. The client is the n-th address from the end: the ones
//   before it may have been written by the client itself. Set it only when
//   this server can't be reached without going through the proxies.
import { subscribe } from "node:diagnostics_channel";
import { isIP } from "node:net";

/**
 * Reads REVERSE_PROXY_COUNT: unset or empty is 0. Anything but a whole
 * number stops the server at startup, rather than counting logins wrongly.
 *
 * @param {string | undefined} value
 * @returns {number}
 */
export function parseProxyCount(value) {
  if (value === undefined || value === "") {
    return 0;
  }
  if (!/^\d+$/.test(value)) {
    throw new Error(`REVERSE_PROXY_COUNT must be a whole number (0 or more), not "${value}".`);
  }

  return Number(value);
}

/**
 * The client's address: the connection's when no proxy stands in front,
 * otherwise the one the outermost proxy added to X-Forwarded-For.
 *
 * @param {string | undefined} remoteAddress address of the connection
 * @param {string | undefined} forwardedFor X-Forwarded-For as received
 * @param {number} proxyCount reverse proxies in front of this server
 * @returns {string | undefined}
 */
export function clientAddress(remoteAddress, forwardedFor, proxyCount) {
  if (proxyCount === 0 || !forwardedFor) {
    return remoteAddress;
  }

  // A request that skipped the outer proxies has fewer addresses: the first
  // one was still added by a proxy
  const addresses = forwardedFor.split(",").map((address) => address.trim());
  const client = addresses[Math.max(0, addresses.length - proxyCount)];

  return isIP(client) ? client : remoteAddress;
}

const proxyCount = parseProxyCount(process.env.REVERSE_PROXY_COUNT);

subscribe("http.server.request.start", ({ request, socket }) => {
  const client = clientAddress(socket.remoteAddress, request.headers["x-forwarded-for"], proxyCount);
  if (client) {
    request.headers["x-forwarded-for"] = client;
  } else {
    delete request.headers["x-forwarded-for"];
  }
});
