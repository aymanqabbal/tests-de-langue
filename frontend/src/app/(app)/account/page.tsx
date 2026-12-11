import type { Metadata } from "next";
import { AccountSummary } from "@/features/account/AccountSummary";
import { ProfileForm } from "@/features/account/ProfileForm";

export const metadata: Metadata = {
  title: "Mon compte",
};

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mon compte</h1>
        <AccountSummary />
      </div>

      <section
        aria-labelledby="profile-title"
        className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
      >
        <h2 id="profile-title" className="text-lg font-semibold">
          Informations personnelles
        </h2>
        <ProfileForm />
      </section>
    </div>
  );
}
