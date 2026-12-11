import { http } from "../http";
import type { User } from "../types";

export type Credentials = {
  email: string;
  password: string;
};

export type Registration = Credentials & {
  name: string;
};

export type RegistrationResult = {
  user: User;
  /** false when the account was created but the automatic sign-in failed */
  authenticated: boolean;
};

export async function login(credentials: Credentials): Promise<User> {
  const { data } = await http.post<{ user: User }>("/auth/login", credentials);

  return data.user;
}

export async function register(registration: Registration): Promise<RegistrationResult> {
  const { data } = await http.post<RegistrationResult>("/auth/register", registration);

  return data;
}

export async function logout(): Promise<void> {
  await http.post("/auth/logout");
}
