import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, adminPassword, logIn, pickDate, pickTime } from "./support";

test("an admin creates a session, finds it in the list and deletes it", async ({ page }, testInfo) => {
  const location = `Centre de test ${testInfo.project.name} ${Date.now()}`;
  // Two years ahead, past the demo sessions
  const day = `${new Date().getFullYear() + 2}-06-15`;

  await logIn(page, ADMIN_EMAIL, adminPassword());
  await page.getByRole("link", { name: "Administration" }).click();
  await expect(page).toHaveURL(/\/admin\/sessions$/);

  await test.step("create the session", async () => {
    await page.getByRole("link", { name: "Nouvelle session" }).click();
    // The list has a "Langue" field too: wait for the form
    await expect(page.getByRole("heading", { name: "Nouvelle session" })).toBeVisible();
    await page.getByLabel("Langue").selectOption({ label: "Allemand" });
    await page.getByLabel("Nombre de places").fill("12");
    await pickDate(page, "Date", day);
    await pickTime(page, "Heure", "10:30");
    await page.getByLabel("Fuseau horaire").selectOption("Europe/Paris");
    await page.getByLabel("Lieu").fill(location);
    await page.getByRole("button", { name: "Créer la session" }).click();

    await expect(page.getByText("La session a été créée.")).toBeVisible();
  });

  const row = page.getByRole("listitem").filter({ hasText: location });

  await test.step("find it in the list, by its day", async () => {
    await pickDate(page, "Du", day);
    await pickDate(page, "Au", day);

    await expect(row).toBeVisible();
    await expect(row).toContainText("Allemand");
  });

  await test.step("delete it", async () => {
    await row.getByRole("button", { name: /^Supprimer/ }).click();
    const dialog = page.getByRole("dialog", { name: "Supprimer cette session ?" });
    await expect(dialog).toContainText(location);
    await dialog.getByRole("button", { name: "Supprimer", exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(row).toHaveCount(0);
  });
});
