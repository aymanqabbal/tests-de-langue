import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { http } from "@/lib/api/http";
import { sessionPage, testSession } from "@/test/sessions";
import { AdminSessionList } from "./AdminSessionList";

const mockReplace = jest.fn();
let mockSearch = "";

jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/sessions",
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

const httpMock = new MockAdapter(http);

const unbooked = testSession({ id: "a1", language: "de", capacity: 10, seatsLeft: 10, location: "Berlin — Mitte" });
const booked = testSession({ id: "b2", capacity: 12, seatsLeft: 7 });

beforeEach(() => {
  mockSearch = "";
});

afterEach(() => {
  httpMock.reset();
});

describe("AdminSessionList", () => {
  it("lists the upcoming sessions with their reservations", async () => {
    httpMock.onGet("/admin/sessions").reply(200, sessionPage([unbooked, booked]));

    render(<AdminSessionList />);

    const [first, second] = await screen.findAllByRole("article");
    expect(first).toHaveTextContent("Allemand");
    expect(first).toHaveTextContent("Vendredi 15 janvier 2027 à 09:30 (Europe/Paris)");
    expect(first).toHaveTextContent("Aucune réservation · 10 places");
    expect(second).toHaveTextContent("5 réservations · 12 places");
    expect(
      within(second).getByRole("link", { name: "Modifier la session de français du vendredi 15 janvier 2027 à 09:30" }),
    ).toHaveAttribute("href", "/admin/sessions/b2");
    expect(
      within(first).getByRole("button", {
        name: "Supprimer la session d’allemand du vendredi 15 janvier 2027 à 09:30",
      }),
    ).toBeInTheDocument();
    expect(httpMock.history.get[0].params).toEqual({ period: "upcoming", page: 1, limit: 10 });
    expect(screen.getByRole("link", { name: "À venir" })).toHaveAttribute("aria-current", "page");
  });

  it("shows the past sessions without editing", async () => {
    mockSearch = "period=past&page=2";
    httpMock.onGet("/admin/sessions").reply(200, sessionPage([booked], { page: 2, totalItems: 11, totalPages: 2 }));

    render(<AdminSessionList />);

    const row = await screen.findByRole("article");
    expect(httpMock.history.get[0].params).toEqual({ period: "past", page: 2, limit: 10 });
    expect(within(row).queryByRole("link", { name: /Modifier/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Passées" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "À venir" })).toHaveAttribute("href", "/admin/sessions");
  });

  it("filters either period by language and date, from the first page", async () => {
    mockSearch = "period=past&page=2&language=de&from=2027-01-01";
    httpMock.onGet("/admin/sessions").reply(200, sessionPage([unbooked], { page: 2, totalItems: 11, totalPages: 2 }));
    const events = userEvent.setup();
    render(<AdminSessionList />);

    await screen.findByRole("article");
    expect(httpMock.history.get[0].params).toEqual({
      period: "past",
      page: 2,
      limit: 10,
      language: "de",
      from: "2027-01-01",
    });
    expect(screen.queryByLabelText("Places disponibles uniquement")).not.toBeInTheDocument();
    // Switching period keeps the filters
    expect(screen.getByRole("link", { name: "À venir" })).toHaveAttribute(
      "href",
      "/admin/sessions?language=de&from=2027-01-01",
    );

    await events.selectOptions(screen.getByLabelText("Langue"), "Espagnol");
    expect(mockReplace).toHaveBeenCalledWith("/admin/sessions?period=past&language=es&from=2027-01-01", {
      scroll: false,
    });
  });

  it("deletes a session once confirmed", async () => {
    httpMock.onGet("/admin/sessions").replyOnce(200, sessionPage([unbooked, booked]));
    httpMock.onGet("/admin/sessions").replyOnce(200, sessionPage([booked]));
    httpMock.onDelete("/admin/sessions/a1").reply(204);
    const events = userEvent.setup();
    render(<AdminSessionList />);

    const [first] = await screen.findAllByRole("article");
    await events.click(within(first).getByRole("button", { name: /^Supprimer/ }));
    const dialog = screen.getByRole("dialog", { name: "Supprimer cette session ?" });
    expect(dialog).toHaveTextContent("Berlin — Mitte");
    await events.click(within(dialog).getByRole("button", { name: "Supprimer" }));

    expect(await screen.findByText("La session a été supprimée.")).toHaveRole("status");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(httpMock.history.delete).toHaveLength(1);
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(1));
  });

  it("explains that a booked session can't be deleted", async () => {
    httpMock.onGet("/admin/sessions").reply(200, sessionPage([booked]));
    const events = userEvent.setup();
    render(<AdminSessionList />);

    await events.click(await screen.findByRole("button", { name: /^Supprimer/ }));

    const dialog = screen.getByRole("dialog", { name: "Suppression impossible" });
    expect(dialog).toHaveTextContent("Cette session a 5 réservations : elle ne peut pas être supprimée.");
    expect(dialog).toHaveTextContent("Vous pouvez toujours modifier ses informations.");
    expect(within(dialog).queryByRole("button", { name: "Supprimer" })).not.toBeInTheDocument();
  });

  it("doesn't suggest editing a booked past session", async () => {
    mockSearch = "period=past";
    httpMock.onGet("/admin/sessions").reply(200, sessionPage([booked]));
    const events = userEvent.setup();
    render(<AdminSessionList />);

    await events.click(await screen.findByRole("button", { name: /^Supprimer/ }));

    const dialog = screen.getByRole("dialog", { name: "Suppression impossible" });
    expect(dialog).toHaveTextContent("Cette session a 5 réservations : elle ne peut pas être supprimée.");
    expect(dialog).not.toHaveTextContent("modifier");
  });

  it("reloads the list when someone booked the session in the meantime", async () => {
    httpMock.onGet("/admin/sessions").reply(200, sessionPage([unbooked]));
    httpMock.onDelete("/admin/sessions/a1").reply(409, { status: 409, code: "session_has_reservations", detail: "" });
    const events = userEvent.setup();
    render(<AdminSessionList />);

    await events.click(await screen.findByRole("button", { name: /^Supprimer/ }));
    await events.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Supprimer" }));

    const dialog = screen.getByRole("dialog");
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Cette session a des réservations : elle ne peut pas être supprimée.",
    );
    expect(httpMock.history.get).toHaveLength(2);
    // Trying again would get the same answer
    expect(within(dialog).queryByRole("button", { name: "Supprimer" })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Fermer" })).toHaveFocus();
  });

  it("confirms a save made on the form page, once", async () => {
    mockSearch = "notice=created";
    httpMock.onGet("/admin/sessions").reply(200, sessionPage([unbooked]));

    render(<AdminSessionList />);

    expect(screen.getByText("La session a été créée.")).toHaveRole("status");
    expect(mockReplace).toHaveBeenCalledWith("/admin/sessions", { scroll: false });
    await screen.findByRole("article");
  });
});
