import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { http } from "@/lib/api/http";
import type { SessionReservation } from "@/lib/api/types";
import { testSession } from "@/test/sessions";
import { SessionReservations } from "./SessionReservations";

const httpMock = new MockAdapter(http);

const john: SessionReservation = {
  id: "r1",
  reservedAt: "2027-01-02T10:00:00+00:00",
  user: { name: "John Smith", email: "john@example.com" },
};
const jane: SessionReservation = {
  id: "r2",
  reservedAt: "2027-01-03T10:00:00+00:00",
  user: { name: "Jane Doe", email: "jane@example.com" },
};

// Far enough ahead, or behind, for the tests not to expire
const upcoming = testSession({ id: "a1", startsAt: "2999-01-15T08:30:00+00:00" });
const past = testSession({ id: "a1", startsAt: "2020-01-15T08:30:00+00:00" });

afterEach(() => {
  httpMock.reset();
});

describe("SessionReservations", () => {
  it("shows who booked a past session, without cancelling", async () => {
    httpMock.onGet("/sessions/a1").reply(200, past);
    httpMock.onGet("/admin/sessions/a1/reservations").reply(200, { items: [john, jane] });

    render(<SessionReservations id="a1" />);

    const [first, second] = within(await screen.findByRole("list", { name: "Réservations" })).getAllByRole("listitem");
    expect(first).toHaveTextContent("JS");
    expect(first).toHaveTextContent("John Smith");
    expect(first).toHaveTextContent("john@example.com");
    expect(first).toHaveTextContent("Réservée le 2 janvier 2027");
    expect(second).toHaveTextContent("jane@example.com");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("cancels a reservation only once confirmed", async () => {
    httpMock.onGet("/sessions/a1").reply(200, upcoming);
    httpMock
      .onGet("/admin/sessions/a1/reservations")
      .replyOnce(200, { items: [john, jane] })
      .onGet("/admin/sessions/a1/reservations")
      .reply(200, { items: [jane] });
    httpMock.onDelete("/reservations/r1").reply(204);
    const events = userEvent.setup();
    render(<SessionReservations id="a1" />);

    await events.click(await screen.findByRole("button", { name: "Annuler la réservation de John Smith" }));
    const dialog = screen.getByRole("dialog", { name: "Annuler cette réservation ?" });
    expect(dialog).toHaveTextContent("john@example.com");
    await events.click(within(dialog).getByRole("button", { name: "Garder la réservation" }));
    expect(httpMock.history.delete).toHaveLength(0);

    await events.click(screen.getByRole("button", { name: "Annuler la réservation de John Smith" }));
    await events.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Annuler la réservation" }));

    expect(await screen.findByText("La réservation a été annulée.")).toBeInTheDocument();
    expect(await screen.findByText("1 réservation · 12 places")).toBeInTheDocument();
    expect(screen.queryByText("john@example.com")).not.toBeInTheDocument();
  });
});
