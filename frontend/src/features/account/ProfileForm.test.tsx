import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { AppHeader } from "@/components/layout/AppHeader";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import { http } from "@/lib/api/http";
import type { User } from "@/lib/api/types";
import { ProfileForm } from "./ProfileForm";

jest.mock("@/lib/utils/navigation");
jest.mock("next/navigation", () => ({ usePathname: () => "/account" }));

const httpMock = new MockAdapter(http);
const user: User = {
  id: "6b1b69c6352eff5dcd0f4a12",
  name: "Jane Doe",
  email: "jane@example.com",
  roles: ["ROLE_USER"],
  createdAt: "2026-12-11T09:30:00+00:00",
};

afterEach(() => {
  httpMock.reset();
});

function renderAccount() {
  render(
    <CurrentUserProvider user={user}>
      <AppHeader />
      <ProfileForm />
    </CurrentUserProvider>,
  );

  return {
    events: userEvent.setup(),
    name: screen.getByLabelText("Nom complet"),
    email: screen.getByLabelText("Adresse email"),
    save: screen.getByRole("button", { name: "Enregistrer" }),
    cancel: screen.getByRole("button", { name: "Annuler" }),
  };
}

describe("ProfileForm", () => {
  it("shows the current values and waits for a change", () => {
    const { name, email, save, cancel } = renderAccount();

    expect(name).toHaveValue("Jane Doe");
    expect(email).toHaveValue("jane@example.com");
    expect(save).toBeDisabled();
    expect(cancel).toBeDisabled();
  });

  it("saves the changed fields only and shows the new name everywhere", async () => {
    httpMock.onPatch("/me").reply(200, { ...user, name: "Jane Smith" });
    const { events, name, save } = renderAccount();

    await events.clear(name);
    await events.type(name, "Jane Smith");
    await events.click(save);

    expect(await screen.findByRole("status")).toHaveTextContent("Vos informations ont été enregistrées.");
    expect(JSON.parse(httpMock.history.patch[0].data)).toEqual({ name: "Jane Smith" });
    // The header reads the same current user
    expect(screen.getByRole("banner")).toHaveTextContent("Jane Smith");
    expect(save).toBeDisabled();
  });

  it("sends the new email as typed, and shows it as the API saved it", async () => {
    httpMock.onPatch("/me").reply(200, { ...user, email: "jane.smith@example.com" });
    const { events, email, save } = renderAccount();

    await events.clear(email);
    await events.type(email, "  Jane.Smith@Example.com ");
    await events.click(save);

    expect(await screen.findByRole("status")).toBeInTheDocument();
    expect(JSON.parse(httpMock.history.patch[0].data)).toEqual({ email: "Jane.Smith@Example.com" });
    expect(email).toHaveValue("jane.smith@example.com");
  });

  it("doesn't call the API when only the case of the email changed", async () => {
    const { events, email, save } = renderAccount();

    await events.clear(email);
    await events.type(email, "JANE@example.com");
    await events.click(save);

    expect(httpMock.history.patch).toHaveLength(0);
    expect(email).toHaveValue("jane@example.com");
  });

  it("shows an email used by another account on the email field", async () => {
    httpMock.onPatch("/me").reply(409, { status: 409, code: "email_already_used" });
    const { events, email, save } = renderAccount();

    await events.clear(email);
    await events.type(email, "bob@example.com");
    await events.click(save);

    expect(await screen.findByText("Cette adresse email est déjà utilisée.")).toBeInTheDocument();
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveFocus();
  });

  it("shows the fields the API refused", async () => {
    httpMock.onPatch("/me").reply(422, {
      status: 422,
      code: "validation_failed",
      violations: [{ propertyPath: "name", message: "This value is too short." }],
    });
    const { events, name, save } = renderAccount();

    await events.type(name, "!");
    await events.click(save);

    expect(await screen.findByText("Cette valeur est invalide.")).toBeInTheDocument();
    expect(name).toHaveAttribute("aria-invalid", "true");
  });

  it("checks the values before calling the API", async () => {
    const { events, name, email, save } = renderAccount();

    await events.clear(name);
    await events.type(name, "J");
    await events.clear(email);
    await events.type(email, "not-an-email");
    await events.click(save);

    expect(await screen.findByText("Le nom doit contenir au moins 2 caractères.")).toBeInTheDocument();
    expect(screen.getByText("Saisissez une adresse email valide.")).toBeInTheDocument();
    expect(httpMock.history.patch).toHaveLength(0);
  });

  it("explains the errors it can't attach to a field", async () => {
    httpMock.onPatch("/me").networkError();
    const { events, name, save } = renderAccount();

    await events.type(name, " Junior");
    await events.click(save);

    expect(await screen.findByRole("alert")).toHaveTextContent("Impossible de joindre le serveur.");
  });

  it("puts the saved values back on cancel", async () => {
    const { events, name, cancel, save } = renderAccount();

    await events.clear(name);
    await events.type(name, "Someone Else");
    await events.click(cancel);

    expect(name).toHaveValue("Jane Doe");
    expect(save).toBeDisabled();
  });
});
