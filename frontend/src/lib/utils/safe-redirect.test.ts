import { DEFAULT_AFTER_LOGIN, safeRedirect } from "./safe-redirect";

describe("safeRedirect", () => {
  it.each(["/reservations", "/admin", "/reservations?page=2&language=fr", "/account#profile"])(
    "keeps the same-site path %s",
    (path) => {
      expect(safeRedirect(path)).toBe(path);
    },
  );

  it.each([
    ["nothing", undefined],
    ["an empty string", ""],
    ["an absolute URL", "https://evil.example/reservations"],
    ["a protocol-relative URL", "//evil.example"],
    ["a backslash trick", "/\\evil.example"],
    ["a javascript: URL", "javascript:alert(1)"],
    ["a relative path", "reservations"],
    ["a tab in the path", "/\t/evil.example"],
  ])("falls back for %s", (_, target) => {
    expect(safeRedirect(target)).toBe(DEFAULT_AFTER_LOGIN);
  });

  it("uses the given fallback", () => {
    expect(safeRedirect("//evil.example", "/")).toBe("/");
  });
});
