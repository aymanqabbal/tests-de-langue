import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { isAdmin } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/server/current-user";
import { DEFAULT_AFTER_LOGIN } from "@/lib/utils/safe-redirect";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  // The route guard read the roles from the token: check the current ones
  if (!user || !isAdmin(user)) {
    redirect(DEFAULT_AFTER_LOGIN);
  }

  return children;
}
