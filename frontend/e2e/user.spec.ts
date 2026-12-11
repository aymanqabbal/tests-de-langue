import { expect, test } from "@playwright/test";
import { API_URL } from "./support";

test("a new user books a session, cancels it, edits their profile and logs out", async ({
  page,
  context,
  request,
}, testInfo) => {
  const email = `e2e-${testInfo.project.name}-${Date.now()}@example.com`;
  const password = "un mot de passe solide";
  const upcoming = page.getByRole("region", { name: "Sessions à venir" });
  const mine = page.getByRole("region", { name: "Mes réservations" });

  await test.step("register", async () => {
    await page.goto("/register");
    await page.getByLabel("Nom complet").fill("Camille Martin");
    await page.getByLabel("Adresse email").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page.getByLabel("Confirmer le mot de passe").fill(password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(page).toHaveURL(/\/reservations$/);
    await expect(mine.getByText("Aucune réservation pour le moment.")).toBeVisible();
  });

  await test.step("book the first session with seats left, then cancel it", async () => {
    const book = upcoming.getByRole("button", { name: /^Réserver /, disabled: false }).first();
    // "Réserver la session d’anglais du …": the rest names the session
    const session = (await book.textContent())!.replace(/^Réserver\s*/, "").trim();
    await book.click();

    await expect(page.getByText("Votre place est réservée.")).toBeVisible();
    const cancel = mine.getByRole("button", { name: `Annuler la réservation de ${session}` });
    await cancel.click();
    const dialog = page.getByRole("dialog", { name: "Annuler cette réservation ?" });
    await dialog.getByRole("button", { name: "Annuler la réservation", exact: true }).click();

    await expect(page.getByText("Votre réservation est annulée.")).toBeVisible();
    await expect(mine.getByText("Aucune réservation pour le moment.")).toBeVisible();
  });

  await test.step("the administration is out of reach", async () => {
    await expect(page.getByRole("link", { name: "Administration" })).toHaveCount(0);
    await page.goto("/admin/sessions");
    await expect(page).toHaveURL(/\/reservations$/);
  });

  await test.step("change their name", async () => {
    await page.getByRole("button", { name: /Camille Martin/ }).click();
    await page.getByRole("menuitem", { name: "Mon compte" }).click();
    await expect(page).toHaveURL(/\/account$/);

    await page.getByLabel("Nom complet").fill("Camille Durand");
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();

    await expect(page.getByText("Vos informations ont été enregistrées.")).toBeVisible();
    // The header follows straight away
    await expect(page.getByRole("button", { name: /Camille Durand/ })).toBeVisible();
  });

  await test.step("log out: the token stops working", async () => {
    const token = (await context.cookies()).find((cookie) => cookie.name === "auth_token")?.value;
    expect(token).toBeTruthy();

    await page.getByRole("button", { name: /Camille Durand/ }).click();
    await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/reservations");
    await expect(page).toHaveURL(/\/login\?next=%2Freservations$/);
    // Even a copy of the token taken before logging out is refused by the API
    const me = await request.get(`${API_URL}/api/me`, { headers: { Authorization: `Bearer ${token}` } });
    expect(me.status()).toBe(401);
  });
});
