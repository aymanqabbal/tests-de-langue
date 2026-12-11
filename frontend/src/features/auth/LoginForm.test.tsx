import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { http } from "@/lib/api/http";
import { hardNavigate } from "@/lib/utils/navigation";
import { LoginForm } from "./LoginForm";

jest.mock("@/lib/utils/navigation");

const httpMock = new MockAdapter(http);
const user = { id: "1", name: "Jane Doe", email: "jane@example.com", roles: ["ROLE_USER"], createdAt: "" };

afterEach(() => {
  httpMock.reset();
});

async function signIn(email: string, password: string) {
  const events = userEvent.setup();
  await events.type(screen.getByLabelText("Adresse email"), email);
  await events.type(screen.getByLabelText("Mot de passe"), password);
  await events.click(screen.getByRole("button", { name: "Se connecter" }));
}

describe("LoginForm", () => {
  it("signs the user in and opens the requested page", async () => {
    httpMock.onPost("/auth/login").reply(200, { user });
    render(<LoginForm next="/admin" />);

    await signIn("  Jane@Example.com ", "password123");

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith("/admin"));
    expect(JSON.parse(httpMock.history.post[0].data)).toEqual({ email: "Jane@Example.com", password: "password123" });
    expect(screen.getByRole("button", { name: "Connexion…" })).toBeDisabled();
  });

  it("opens the reservations when the requested page is on another site", async () => {
    httpMock.onPost("/auth/login").reply(200, { user });
    render(<LoginForm next="https://evil.example" />);

    await signIn("jane@example.com", "password123");

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith("/reservations"));
  });

  it("checks the fields before calling the API", async () => {
    render(<LoginForm />);

    await userEvent.click(screen.getByRole("button", { name: "Se connecter" }));

    expect(await screen.findByText("Saisissez votre adresse email.")).toBeInTheDocument();
    expect(screen.getByText("Saisissez votre mot de passe.")).toBeInTheDocument();
    expect(screen.getByLabelText("Adresse email")).toHaveAttribute("aria-invalid", "true");
    expect(httpMock.history.post).toHaveLength(0);
  });

  it("explains wrong credentials", async () => {
    httpMock.onPost("/auth/login").reply(401, { status: 401, code: "invalid_credentials" });
    render(<LoginForm />);

    await signIn("jane@example.com", "wrong-password");

    expect(await screen.findByRole("alert")).toHaveTextContent("Adresse email ou mot de passe incorrect.");
    expect(hardNavigate).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Se connecter" })).toBeEnabled();
  });

  it("explains the throttling", async () => {
    httpMock.onPost("/auth/login").reply(429, { status: 429, code: "too_many_attempts" });
    render(<LoginForm />);

    await signIn("jane@example.com", "wrong-password");

    expect(await screen.findByRole("alert")).toHaveTextContent("Trop de tentatives de connexion.");
  });

  it("explains an expired session", () => {
    render(<LoginForm notice="expired" />);

    expect(screen.getByRole("status")).toHaveTextContent("Votre session a expiré.");
  });
});
