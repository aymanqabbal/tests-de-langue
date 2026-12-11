import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { http } from "@/lib/api/http";
import type { Paginated, TestSession } from "@/lib/api/types";
import { pickDate } from "@/test/pickers";
import { SessionBrowser } from "./SessionBrowser";

const mockReplace = jest.fn();
let mockSearch = "";

jest.mock("next/navigation", () => ({
  usePathname: () => "/reservations",
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

const httpMock = new MockAdapter(http);

function session(overrides: Partial<TestSession> = {}): TestSession {
  return {
    id: "6b1bb2654123f7dba607127e",
    language: "fr",
    date: "2027-01-15",
    time: "09:30",
    timezone: "Europe/Paris",
    startsAt: "2027-01-15T08:30:00+00:00",
    location: "Paris — Centre Opéra",
    capacity: 12,
    seatsLeft: 7,
    isFull: false,
    bookedByMe: false,
    myReservationId: null,
    ...overrides,
  };
}

function page(items: TestSession[], pagination: Partial<Paginated<TestSession>["pagination"]> = {}) {
  return {
    items,
    pagination: { page: 1, limit: 10, totalItems: items.length, totalPages: items.length > 0 ? 1 : 0, ...pagination },
  };
}

function renderBrowser() {
  render(<SessionBrowser version={0} onBook={jest.fn()} onCancel={jest.fn()} />);
}

beforeEach(() => {
  mockSearch = "";
});

afterEach(() => {
  httpMock.reset();
});

describe("SessionBrowser", () => {
  it("shows the upcoming sessions with their seats", async () => {
    const full = session({
      id: "2",
      language: "ar",
      date: "2027-01-16",
      location: "Dubaï — Knowledge Park",
      seatsLeft: 0,
      isFull: true,
    });
    httpMock.onGet("/sessions").reply(200, page([session(), full, session({ id: "3", language: "de", seatsLeft: 1 })]));

    renderBrowser();

    const items = await screen.findAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(within(items[0]).getByRole("heading", { name: "Français" })).toBeInTheDocument();
    expect(items[0]).toHaveTextContent("Vendredi 15 janvier 2027 · 09:30");
    expect(items[0]).toHaveTextContent("Paris — Centre Opéra");
    expect(items[0]).toHaveTextContent("7 places restantes");
    expect(items[1]).toHaveTextContent("Arabe");
    expect(items[1]).toHaveTextContent("Complet");
    expect(items[2]).toHaveTextContent("1 place restante");
    expect(screen.getByText("3 sessions")).toBeInTheDocument();
  });

  it("asks the API for the page and the filters of the URL", async () => {
    mockSearch = "page=2&language=fr&from=2027-01-01&to=2027-01-31&available=1";
    httpMock.onGet("/sessions").reply(200, page([session()], { page: 2, totalItems: 11, totalPages: 2 }));

    renderBrowser();

    await screen.findByText("11 sessions");
    expect(httpMock.history.get[0].params).toEqual({
      page: 2,
      limit: 10,
      language: "fr",
      from: "2027-01-01",
      to: "2027-01-31",
      available: 1,
    });
    expect(screen.getByLabelText("Langue")).toHaveValue("fr");
    expect(screen.getByLabelText("Du")).toHaveTextContent("1 janvier 2027");
    expect(screen.getByLabelText("Au")).toHaveTextContent("31 janvier 2027");
    expect(screen.getByLabelText("Places disponibles uniquement")).toBeChecked();
  });

  it("goes back to the first page when a filter changes", async () => {
    mockSearch = "page=3&available=1";
    httpMock.onGet("/sessions").reply(200, page([session()], { page: 3, totalItems: 25, totalPages: 3 }));
    const events = userEvent.setup();
    renderBrowser();
    await screen.findByText("25 sessions");

    await events.selectOptions(screen.getByLabelText("Langue"), "Allemand");

    expect(mockReplace).toHaveBeenCalledWith("/reservations?language=de&available=1", { scroll: false });
  });

  it("picks and clears the dates in a calendar", async () => {
    mockSearch = "to=2027-01-31&available=1";
    httpMock.onGet("/sessions").reply(200, page([session()]));
    const events = userEvent.setup();
    renderBrowser();
    await screen.findByText("1 session");

    await pickDate(events, "Du", "2027-01-10");
    expect(mockReplace).toHaveBeenLastCalledWith("/reservations?from=2027-01-10&to=2027-01-31&available=1", {
      scroll: false,
    });

    await events.click(screen.getByLabelText("Au"));
    await events.click(screen.getByRole("button", { name: "Effacer la date" }));
    expect(mockReplace).toHaveBeenLastCalledWith("/reservations?available=1", { scroll: false });
  });

  it("offers to clear the filters when nothing matches", async () => {
    mockSearch = "language=nl&available=1";
    httpMock.onGet("/sessions").reply(200, page([]));
    const events = userEvent.setup();
    renderBrowser();

    expect(await screen.findByText("Aucune session ne correspond à ces critères.")).toBeInTheDocument();
    await events.click(screen.getByRole("button", { name: "Effacer les filtres" }));

    expect(mockReplace).toHaveBeenCalledWith("/reservations", { scroll: false });
  });

  it("links a page past the end to the last page", async () => {
    mockSearch = "page=9&language=en";
    httpMock.onGet("/sessions").reply(200, page([], { page: 9, totalItems: 25, totalPages: 3 }));

    renderBrowser();

    expect(await screen.findByText("Cette page n’existe plus.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aller à la dernière page" })).toHaveAttribute(
      "href",
      "/reservations?page=3&language=en",
    );
  });

  it("explains a failure and tries again on demand", async () => {
    httpMock.onGet("/sessions").replyOnce(502, { status: 502, code: "backend_unavailable" });
    httpMock.onGet("/sessions").replyOnce(200, page([session()]));
    const events = userEvent.setup();
    renderBrowser();

    expect(await screen.findByRole("alert")).toHaveTextContent("Le service est momentanément indisponible.");
    await events.click(screen.getByRole("button", { name: "Réessayer" }));

    expect(await screen.findByText("1 session")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
