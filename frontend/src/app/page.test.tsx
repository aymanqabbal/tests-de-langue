import { render, screen } from "@testing-library/react";
import Home from "./page";

describe("Home page", () => {
  it("introduces the booking service", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Réservez votre session d’examen" }),
    ).toBeInTheDocument();
  });

  it("links to the login and registration pages", () => {
    render(<Home />);

    expect(screen.getByRole("link", { name: "Se connecter" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Créer un compte" })).toHaveAttribute("href", "/register");
  });
});
