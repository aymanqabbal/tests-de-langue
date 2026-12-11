import { render, screen } from "@testing-library/react";
import Home from "./page";

describe("Home page", () => {
  it("introduces the booking service", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Réservez votre session d’examen" }),
    ).toBeInTheDocument();
  });
});
