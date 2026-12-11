import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import { http } from "@/lib/api/http";
import type { Role, User } from "@/lib/api/types";
import { hardNavigate } from "@/lib/utils/navigation";
import { AppHeader } from "./AppHeader";

jest.mock("@/lib/utils/navigation");
jest.mock("next/navigation", () => ({ usePathname: () => "/reservations" }));

const httpMock = new MockAdapter(http);

afterEach(() => {
  httpMock.reset();
});

function renderHeader(roles: Role[] = ["ROLE_USER"]) {
  const user: User = { id: "1", name: "Jane Doe", email: "jane@example.com", roles, createdAt: "" };

  return render(
    <CurrentUserProvider user={user}>
      <AppHeader />
    </CurrentUserProvider>,
  );
}

describe("AppHeader", () => {
  it("shows the user's initials and the current section", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Tests de langue" })).toHaveAttribute("href", "/reservations");
    expect(screen.getByRole("button", { name: "Jane Doe" })).toHaveTextContent("JD");
    expect(screen.getByRole("link", { name: "Réservations" })).toHaveAttribute("aria-current", "page");
  });

  it("only shows the administration to admins", () => {
    const { unmount } = renderHeader(["ROLE_USER"]);
    expect(screen.queryByRole("link", { name: "Administration" })).not.toBeInTheDocument();
    unmount();

    renderHeader(["ROLE_ADMIN", "ROLE_USER"]);
    expect(screen.getByRole("link", { name: "Administration" })).toHaveAttribute("href", "/admin");
  });

  it("leads to the account page and signs out from the user menu", async () => {
    httpMock.onPost("/auth/logout").reply(204);
    renderHeader();

    await userEvent.click(screen.getByRole("button", { name: "Jane Doe" }));
    expect(screen.getByRole("menuitem", { name: "Mon compte" })).toHaveAttribute("href", "/account");
    await userEvent.click(screen.getByRole("menuitem", { name: "Se déconnecter" }));

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith("/login"));
    expect(httpMock.history.post).toHaveLength(1);
  });

  it("goes to the login page when the API refuses the session", async () => {
    httpMock.onGet("/me").reply(401, { status: 401, code: "token_expired" });
    renderHeader();

    await expect(http.get("/me")).rejects.toMatchObject({ code: "token_expired" });

    expect(hardNavigate).toHaveBeenCalledWith("/login?expired=1&next=%2F");
  });
});
