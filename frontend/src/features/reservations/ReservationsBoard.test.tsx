import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { http } from "@/lib/api/http";
import type { Reservation } from "@/lib/api/types";
import { sessionPage, testSession } from "@/test/sessions";
import { ReservationsBoard } from "./ReservationsBoard";

jest.mock("next/navigation", () => ({
  usePathname: () => "/reservations",
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const httpMock = new MockAdapter(http);

const open = testSession({ id: "a1" });
const booked = testSession({ id: "a1", seatsLeft: 6, bookedByMe: true, myReservationId: "r1" });

function reservation(overrides: Partial<Reservation> = {}): Reservation {
  return { id: "r1", reservedAt: "2027-01-02T10:00:00+00:00", canCancel: true, session: booked, ...overrides };
}

afterEach(() => {
  httpMock.reset();
  jest.useRealTimers();
});

describe("ReservationsBoard", () => {
  it("books a session and shows it among my reservations", async () => {
    jest.useFakeTimers();
    httpMock
      .onGet("/sessions")
      .replyOnce(200, sessionPage([open]))
      .onGet("/sessions")
      .reply(200, sessionPage([booked]));
    httpMock
      .onGet("/me/reservations")
      .replyOnce(200, { items: [] })
      .onGet("/me/reservations")
      .reply(200, { items: [reservation()] });
    httpMock.onPost("/reservations").reply(201, reservation());
    const events = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<ReservationsBoard />);

    await events.click(await screen.findByRole("button", { name: /^Réserver la session de français/ }));

    expect(JSON.parse(httpMock.history.post[0].data)).toEqual({ sessionId: "a1" });
    expect(await screen.findByText("Votre place est réservée.")).toBeInTheDocument();
    const mine = await screen.findByRole("list", { name: "À venir" });
    expect(mine).toHaveTextContent("Français");
    expect(await screen.findByRole("button", { name: /^Réservée la session de français/ })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /^Réserver/ })).not.toBeInTheDocument();

    // The confirmation must not stay over the list: it closes, then fades out
    act(() => jest.advanceTimersByTime(5000));
    act(() => jest.advanceTimersByTime(150));
    expect(screen.queryByText("Votre place est réservée.")).not.toBeInTheDocument();
  });

  it("explains why a booking was refused and reloads the list", async () => {
    const full = testSession({ id: "a1", seatsLeft: 0, isFull: true });
    httpMock
      .onGet("/sessions")
      .replyOnce(200, sessionPage([open]))
      .onGet("/sessions")
      .reply(200, sessionPage([full]));
    httpMock.onGet("/me/reservations").reply(200, { items: [] });
    httpMock.onPost("/reservations").reply(409, { status: 409, code: "session_full", detail: "" });
    const events = userEvent.setup();
    render(<ReservationsBoard />);

    await events.click(await screen.findByRole("button", { name: /^Réserver/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Cette session est complète.");
    expect(await screen.findByText("Complet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Réserver/ })).toBeDisabled();
  });

  it("cancels a reservation once confirmed, but not a past one", async () => {
    const past = reservation({
      id: "r0",
      canCancel: false,
      session: testSession({ id: "z9", language: "de", date: "2026-11-02" }),
    });
    httpMock.onGet("/sessions").reply(200, sessionPage([]));
    httpMock
      .onGet("/me/reservations")
      .replyOnce(200, { items: [past, reservation()] })
      .onGet("/me/reservations")
      .reply(200, { items: [past] });
    httpMock.onDelete("/reservations/r1").reply(204);
    const events = userEvent.setup();
    render(<ReservationsBoard />);

    const history = await screen.findByRole("list", { name: "Passées" });
    expect(within(history).queryByRole("button")).not.toBeInTheDocument();
    await events.click(screen.getByRole("button", { name: /^Annuler la réservation de la session de français/ }));
    expect(httpMock.history.delete).toHaveLength(0);
    await events.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Annuler la réservation" }));

    expect(await screen.findByText("Votre réservation est annulée.")).toBeInTheDocument();
    expect(await screen.findByText("Aucune réservation à venir.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("offers no retry once the session has started, and moves the reservation to the past ones", async () => {
    httpMock.onGet("/sessions").reply(200, sessionPage([]));
    httpMock
      .onGet("/me/reservations")
      .replyOnce(200, { items: [reservation()] })
      .onGet("/me/reservations")
      .reply(200, { items: [reservation({ canCancel: false })] });
    httpMock.onDelete("/reservations/r1").reply(409, { status: 409, code: "session_started", detail: "" });
    const events = userEvent.setup();
    render(<ReservationsBoard />);

    await events.click(await screen.findByRole("button", { name: /^Annuler la réservation de la session/ }));
    const dialog = screen.getByRole("dialog");
    await events.click(within(dialog).getByRole("button", { name: "Annuler la réservation" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Cette session a déjà commencé.");
    expect(within(dialog).queryByRole("button", { name: "Annuler la réservation" })).not.toBeInTheDocument();
    await events.click(within(dialog).getByRole("button", { name: "Fermer" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByRole("list", { name: "Passées" })).toHaveTextContent("Français");
  });
});
