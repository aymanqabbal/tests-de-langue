import { http } from "../http";
import type { User } from "../types";

/** Fields to change: the ones left out keep their value */
export type ProfileChanges = {
  name?: string;
  email?: string;
};

export async function updateProfile(changes: ProfileChanges): Promise<User> {
  const { data } = await http.patch<User>("/me", changes);

  return data;
}
