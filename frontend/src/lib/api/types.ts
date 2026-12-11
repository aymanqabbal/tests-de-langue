export type Role = "ROLE_USER" | "ROLE_ADMIN";

/** A user as the API returns it (GET /api/me, login, registration) */
export type User = {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  createdAt: string;
};

export function isAdmin(user: Pick<User, "roles">): boolean {
  return user.roles.includes("ROLE_ADMIN");
}

/** ISO 639-1 codes of the languages sessions can be about */
export const LANGUAGE_CODES = ["en", "fr", "de", "es", "it", "pt", "nl", "ar"] as const;

export type Language = (typeof LANGUAGE_CODES)[number];

/**
 * A test session. `date` and `time` are local to the test centre
 * (`timezone`), `startsAt` is the same moment in UTC.
 */
export type TestSession = {
  id: string;
  language: Language;
  date: string;
  time: string;
  timezone: string;
  startsAt: string;
  location: string;
  capacity: number;
  seatsLeft: number;
  isFull: boolean;
  /** The signed-in user holds a seat */
  bookedByMe: boolean;
  myReservationId: string | null;
};

export type Reservation = {
  id: string;
  reservedAt: string;
  /** False once the session has started */
  canCancel: boolean;
  session: TestSession;
};

/** A reservation as an admin sees it: who holds the seat */
export type SessionReservation = {
  id: string;
  reservedAt: string;
  user: Pick<User, "name" | "email">;
};

export type Pagination = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
};

export type Paginated<T> = {
  items: T[];
  pagination: Pagination;
};
