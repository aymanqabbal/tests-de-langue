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
