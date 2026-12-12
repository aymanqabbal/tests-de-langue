import { expect, type Page } from "@playwright/test";

/** The API itself, to check what the browser can't see (a revoked token) */
export const API_URL = process.env.API_URL ?? "http://localhost:8000";

/** The administrator the demo data creates */
export const ADMIN_EMAIL = "admin@example.com";

export function adminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error("ADMIN_PASSWORD is not set: run these tests with `make e2e`.");
  }

  return password;
}

export async function logIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Adresse email").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/reservations$/);
}

/** Picks "2027-02-15" in the calendar of a date field */
export async function pickDate(page: Page, label: string, isoDay: string) {
  const [year, month, day] = isoDay.split("-").map(Number);
  await page.getByLabel(label, { exact: true }).click();

  const calendar = page.getByRole("dialog", { name: `${label} : choisir une date` });
  await calendar.getByLabel("Choisir l'année").selectOption(String(year));
  await calendar.getByLabel("Choisir le mois").selectOption(String(month - 1));
  const name = new Date(year, month - 1, day).toLocaleDateString("fr-FR", { dateStyle: "long" });
  await calendar.getByRole("button", { name: new RegExp(` ${name}`) }).click();
  await expect(calendar).toBeHidden();
}

/** Picks "14:30" in the hours and minutes of a time field */
export async function pickTime(page: Page, label: string, time: string) {
  const [hour, minute] = time.split(":");
  await page.getByLabel(label, { exact: true }).click();

  const picker = page.getByRole("dialog", { name: `${label} : choisir une heure` });
  await picker.getByRole("listbox", { name: "Heures" }).getByRole("option", { name: hour, exact: true }).click();
  await picker.getByRole("listbox", { name: "Minutes" }).getByRole("option", { name: minute, exact: true }).click();
  await expect(picker).toBeHidden();
}
