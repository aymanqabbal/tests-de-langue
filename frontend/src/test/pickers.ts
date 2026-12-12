import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

/** Picks "2027-02-15" in the calendar of a DateField */
export async function pickDate(events: UserEvent, label: string, isoDay: string) {
  const [year, month, day] = isoDay.split("-").map(Number);
  await events.click(screen.getByLabelText(label));

  const calendar = screen.getByRole("dialog", { name: `${label} : choisir une date` });
  await events.selectOptions(within(calendar).getByLabelText("Choisir l'année"), String(year));
  await events.selectOptions(within(calendar).getByLabelText("Choisir le mois"), String(month - 1));
  const name = new Date(year, month - 1, day).toLocaleDateString("fr-FR", { dateStyle: "long" });
  await events.click(within(calendar).getByRole("button", { name: new RegExp(` ${name}`) }));
}

/** Picks "14:30" in the hours and minutes of a TimeField */
export async function pickTime(events: UserEvent, label: string, time: string) {
  const [hour, minute] = time.split(":");
  await events.click(screen.getByLabelText(label));

  const picker = screen.getByRole("dialog", { name: `${label} : choisir une heure` });
  await events.click(
    within(within(picker).getByRole("listbox", { name: "Heures" })).getByRole("option", { name: hour }),
  );
  await events.click(
    within(within(picker).getByRole("listbox", { name: "Minutes" })).getByRole("option", { name: minute }),
  );
}
