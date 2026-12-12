import type { User } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/server/current-user";
import AdminLayout from "./layout";

jest.mock("@/lib/server/current-user", () => ({ getCurrentUser: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn((path: string) => {
    throw new Error(`redirect to ${path}`);
  }),
}));

function signedInAs(roles: User["roles"]) {
  jest
    .mocked(getCurrentUser)
    .mockResolvedValue({ id: "u1", name: "Ada", email: "ada@example.test", roles, createdAt: "" });
}

describe("admin layout", () => {
  it("checks the current roles from the API, not the ones in the token", async () => {
    signedInAs(["ROLE_ADMIN", "ROLE_USER"]);

    await expect(AdminLayout({ children: "admin page" })).resolves.toBe("admin page");
  });

  it("sends other users back to their reservations", async () => {
    signedInAs(["ROLE_USER"]);

    await expect(AdminLayout({ children: "admin page" })).rejects.toThrow("redirect to /reservations");
  });
});
