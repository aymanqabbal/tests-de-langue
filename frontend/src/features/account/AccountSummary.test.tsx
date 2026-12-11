import { render, screen } from "@testing-library/react";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import type { Role } from "@/lib/api/types";
import { AccountSummary } from "./AccountSummary";

jest.mock("@/lib/utils/navigation");

function renderSummary(roles: Role[]) {
  const user = { id: "1", name: "Jane Doe", email: "jane@example.com", roles, createdAt: "2026-12-10T23:30:00+00:00" };

  render(
    <CurrentUserProvider user={user}>
      <AccountSummary />
    </CurrentUserProvider>,
  );
}

describe("AccountSummary", () => {
  it("shows since when the user is a member, in French time", () => {
    renderSummary(["ROLE_USER"]);

    expect(screen.getByText("Membre depuis le 11 décembre 2026")).toBeInTheDocument();
    expect(screen.queryByText("Administrateur")).not.toBeInTheDocument();
  });

  it("shows the admin role", () => {
    renderSummary(["ROLE_ADMIN", "ROLE_USER"]);

    expect(screen.getByText("Administrateur")).toBeInTheDocument();
  });
});
