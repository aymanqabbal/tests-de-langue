"use client";

import { useCurrentUser } from "./CurrentUserProvider";

/**
 * The signed-in user's name, from the client context: pages can show it
 * without asking the API again, and it follows profile changes.
 */
export function CurrentUserName() {
  return useCurrentUser().user.name;
}
