import type { Paginated, TestSession } from "@/lib/api/types";

export function testSession(overrides: Partial<TestSession> = {}): TestSession {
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

export function sessionPage(items: TestSession[], pagination: Partial<Paginated<TestSession>["pagination"]> = {}) {
  return {
    items,
    pagination: { page: 1, limit: 10, totalItems: items.length, totalPages: items.length > 0 ? 1 : 0, ...pagination },
  };
}
