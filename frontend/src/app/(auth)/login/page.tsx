import type { Metadata } from "next";
import { LoginForm, type LoginNotice } from "@/features/auth/LoginForm";

export const metadata: Metadata = {
  title: "Connexion",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  let notice: LoginNotice | undefined;
  if (params.expired !== undefined) {
    notice = "expired";
  } else if (params.registered !== undefined) {
    notice = "registered";
  }

  return <LoginForm next={next} notice={notice} />;
}
