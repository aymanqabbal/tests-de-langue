/** @jest-environment node */
import { clientAddress, parseProxyCount } from "./real-client-ip.mjs";

describe("clientAddress", () => {
  it("ignores the X-Forwarded-For a client sends straight to the server", () => {
    expect(clientAddress("::ffff:203.0.113.7", "198.51.100.1", 0)).toBe("::ffff:203.0.113.7");
  });

  it("takes the address the outermost proxy added, not the ones the client wrote", () => {
    expect(clientAddress("172.19.0.5", "198.51.100.1, 203.0.113.7", 1)).toBe("203.0.113.7");
    expect(clientAddress("10.0.0.2", "198.51.100.1, 203.0.113.7, 10.0.0.1", 2)).toBe("203.0.113.7");
  });

  it("falls back to the connection's address when the proxy sent no IP", () => {
    expect(clientAddress("172.19.0.5", undefined, 1)).toBe("172.19.0.5");
    expect(clientAddress("172.19.0.5", "unknown", 1)).toBe("172.19.0.5");
  });
});

describe("parseProxyCount", () => {
  it("defaults to no proxy and refuses anything but a whole number", () => {
    expect(parseProxyCount(undefined)).toBe(0);
    expect(parseProxyCount("")).toBe(0);
    expect(parseProxyCount("1")).toBe(1);
    for (const value of ["-1", "1.5", "one"]) {
      expect(() => parseProxyCount(value)).toThrow("REVERSE_PROXY_COUNT");
    }
  });
});
