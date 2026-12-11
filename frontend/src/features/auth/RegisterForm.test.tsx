import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { http } from "@/lib/api/http";
import { hardNavigate } from "@/lib/utils/navigation";
import { RegisterForm } from "./RegisterForm";

jest.mock("@/lib/utils/navigation");

const httpMock = new MockAdapter(http);
const user = { id: "1", name: "Jane Doe", email: "jane@example.com", roles: ["ROLE_USER"], createdAt: "" };

afterEach(() => {
  httpMock.reset();
});

async function fillIn(values: { name: string; email: string; password: string; confirmation: string }) {
  const events = userEvent.setup();
  await events.type(screen.getByLabelText("Nom complet"), values.name);
  await events.type(screen.getByLabelText("Adresse email"), values.email);
  await events.type(screen.getByLabelText("Mot de passe"), values.password);
  await events.type(screen.getByLabelText("Confirmer le mot de passe"), values.confirmation);
  await events.click(screen.getByRole("button", { name: "Créer mon compte" }));
}

const valid = { name: "Jane Doe", email: "jane@example.com", password: "password123", confirmation: "password123" };

describe("RegisterForm", () => {
  it("creates the account and opens the reservations", async () => {
    httpMock.onPost("/auth/register").reply(201, { user, authenticated: true });
    render(<RegisterForm />);

    await fillIn(valid);

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith("/reservations"));
    expect(JSON.parse(httpMock.history.post[0].data)).toEqual({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "password123",
    });
  });

  it("sends the user to the login page when the automatic sign-in failed", async () => {
    httpMock.onPost("/auth/register").reply(201, { user, authenticated: false });
    render(<RegisterForm />);

    await fillIn(valid);

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith("/login?registered=1"));
  });

  it("checks that the passwords match", async () => {
    render(<RegisterForm />);

    await fillIn({ ...valid, confirmation: "something-else" });

    expect(await screen.findByText("Les mots de passe ne correspondent pas.")).toBeInTheDocument();
    expect(httpMock.history.post).toHaveLength(0);
  });

  it("checks the API's rules before calling it", async () => {
    render(<RegisterForm />);

    await fillIn({ name: "J", email: "not-an-email", password: "short", confirmation: "short" });

    expect(await screen.findByText("Le nom doit contenir au moins 2 caractères.")).toBeInTheDocument();
    expect(screen.getByText("Saisissez une adresse email valide.")).toBeInTheDocument();
    expect(screen.getByText("Le mot de passe doit contenir au moins 8 caractères.")).toBeInTheDocument();
    expect(httpMock.history.post).toHaveLength(0);
  });

  it("shows an email that is already used on the email field", async () => {
    httpMock.onPost("/auth/register").reply(409, { status: 409, code: "email_already_used" });
    render(<RegisterForm />);

    await fillIn(valid);

    expect(await screen.findByText("Cette adresse email est déjà utilisée.")).toBeInTheDocument();
    expect(screen.getByLabelText("Adresse email")).toHaveAttribute("aria-invalid", "true");
    expect(hardNavigate).not.toHaveBeenCalled();
  });

  it("shows the errors it can't attach to a field", async () => {
    httpMock.onPost("/auth/register").reply(502, { status: 502, code: "backend_unavailable" });
    render(<RegisterForm />);

    await fillIn(valid);

    expect(await screen.findByRole("alert")).toHaveTextContent("Le service est momentanément indisponible.");
  });
});
