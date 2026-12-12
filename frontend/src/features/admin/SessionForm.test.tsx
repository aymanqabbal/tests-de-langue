import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { createSession, type SessionInput, updateSession } from "@/lib/api/endpoints/admin-sessions";
import { http } from "@/lib/api/http";
import { pickDate } from "@/test/pickers";
import { testSession } from "@/test/sessions";
import { SessionForm } from "./SessionForm";

const httpMock = new MockAdapter(http);

afterEach(() => {
  httpMock.reset();
});

function problem(
  status: number,
  code: string,
  violations?: { propertyPath: string; message: string; code?: string }[],
) {
  return [status, { type: "about:blank", title: "Error", status, code, detail: code, violations }] as const;
}

async function fillIn(
  values: Partial<Record<"language" | "date" | "time" | "timezone" | "location" | "capacity", string>>,
) {
  const events = userEvent.setup();
  if (values.language !== undefined) {
    await events.selectOptions(screen.getByLabelText("Langue"), values.language);
  }
  if (values.capacity !== undefined) {
    await events.clear(screen.getByLabelText("Nombre de places"));
    await events.type(screen.getByLabelText("Nombre de places"), values.capacity);
  }
  if (values.date !== undefined) {
    await pickDate(events, "Date", values.date);
  }
  if (values.time !== undefined) {
    await events.clear(screen.getByLabelText("Heure"));
    await events.type(screen.getByLabelText("Heure"), values.time);
  }
  if (values.timezone !== undefined) {
    await events.selectOptions(screen.getByLabelText("Fuseau horaire"), values.timezone);
  }
  if (values.location !== undefined) {
    await events.clear(screen.getByLabelText("Lieu"));
    await events.type(screen.getByLabelText("Lieu"), values.location);
  }

  return events;
}

const VALID = {
  language: "de",
  capacity: "15",
  date: "2027-02-15",
  time: "14:00",
  timezone: "Europe/Berlin",
  location: "  Berlin — Mitte ",
};

function renderCreateForm() {
  const onSubmit = jest.fn(async (input: SessionInput) => {
    await createSession(input);
  });
  render(<SessionForm submitLabel="Créer la session" cancelHref="/admin/sessions" onSubmit={onSubmit} />);

  return onSubmit;
}

describe("SessionForm", () => {
  it("sends the new session", async () => {
    httpMock.onPost("/admin/sessions").reply(201, testSession());
    const onSubmit = renderCreateForm();

    const events = await fillIn(VALID);
    await events.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(JSON.parse(httpMock.history.post[0].data)).toEqual({
      language: "de",
      date: "2027-02-15",
      time: "14:00",
      timezone: "Europe/Berlin",
      location: "Berlin — Mitte",
      capacity: 15,
    });

    // Saved: until the next page shows, a second click would create it again
    await act(() => onSubmit.mock.results[0].value);
    expect(screen.getByRole("button", { name: "Enregistrement…" })).toBeDisabled();
  });

  it("starts in Paris time and explains each missing field", async () => {
    renderCreateForm();
    expect(screen.getByLabelText("Fuseau horaire")).toHaveValue("Europe/Paris");

    await userEvent.setup().click(screen.getByRole("button", { name: "Créer la session" }));

    expect(screen.getByLabelText("Langue")).toHaveAccessibleDescription("Choisissez une langue.");
    expect(screen.getByLabelText("Nombre de places")).toHaveAccessibleDescription("Saisissez le nombre de places.");
    expect(screen.getByLabelText("Date")).toHaveAccessibleDescription("Saisissez une date.");
    expect(screen.getByLabelText("Heure")).toHaveAccessibleDescription("Saisissez une heure.");
    expect(screen.getByLabelText("Lieu")).toHaveAccessibleDescription("Saisissez le lieu.");
    expect(httpMock.history.post).toHaveLength(0);
  });

  it.each([
    ["session_in_the_past", "date", "Date", "La session doit commencer dans le futur."],
    [
      "nonexistent_local_time",
      "time",
      "Heure",
      "Cette heure n’existe pas ce jour-là dans ce fuseau horaire (changement d’heure).",
    ],
  ])("explains the %s rule of the API on its field", async (code, propertyPath, label, message) => {
    httpMock
      .onPost("/admin/sessions")
      .reply(...problem(422, "validation_failed", [{ propertyPath, message: "English message", code }]));
    renderCreateForm();

    const events = await fillIn(VALID);
    await events.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(await screen.findByLabelText(label)).toHaveAccessibleDescription(message);
    expect(screen.getByLabelText(label)).toHaveFocus();
  });

  describe("on an existing session", () => {
    const booked = testSession({ id: "abc", language: "fr", capacity: 12, seatsLeft: 7 });

    function renderEditForm() {
      render(
        <SessionForm
          session={booked}
          submitLabel="Enregistrer"
          cancelHref="/admin/sessions"
          onSubmit={(input) => updateSession(booked.id, input).then(() => undefined)}
        />,
      );
    }

    it("starts from its values and saves once something changed", async () => {
      httpMock.onPut("/admin/sessions/abc").reply(200, booked);
      renderEditForm();

      expect(screen.getByLabelText("Langue")).toHaveValue("fr");
      expect(screen.getByLabelText("Date")).toHaveTextContent("15 janvier 2027");
      expect(screen.getByLabelText("Heure")).toHaveValue("09:30");
      expect(screen.getByLabelText("Nombre de places")).toHaveValue(12);
      expect(screen.getByLabelText("Nombre de places")).toHaveAccessibleDescription("Déjà réservées : 5.");
      const save = screen.getByRole("button", { name: "Enregistrer" });
      expect(save).toBeDisabled();

      const events = await fillIn({ location: "Paris — Centre Bastille" });
      await events.click(save);

      expect(JSON.parse(httpMock.history.put[0].data)).toEqual({
        language: "fr",
        date: "2027-01-15",
        time: "09:30",
        timezone: "Europe/Paris",
        location: "Paris — Centre Bastille",
        capacity: 12,
      });
    });

    it("keeps the capacity above the reservations", async () => {
      renderEditForm();

      const events = await fillIn({ capacity: "4" });
      await events.click(screen.getByRole("button", { name: "Enregistrer" }));

      expect(screen.getByLabelText("Nombre de places")).toHaveAccessibleDescription(
        "Déjà réservées : 5. 5 places sont déjà réservées : prévoyez-en au moins autant.",
      );
      expect(httpMock.history.put).toHaveLength(0);
    });

    it("explains when seats were booked in the meantime", async () => {
      httpMock.onPut("/admin/sessions/abc").reply(...problem(409, "capacity_below_reserved"));
      renderEditForm();

      const events = await fillIn({ capacity: "6" });
      await events.click(screen.getByRole("button", { name: "Enregistrer" }));

      expect(
        await screen.findByText("Le nombre de places ne peut pas être inférieur au nombre de réservations."),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Nombre de places")).toHaveFocus();
    });

    it("keeps a time zone that isn't in the list", () => {
      render(
        <SessionForm
          session={testSession({ timezone: "America/New_York" })}
          submitLabel="Enregistrer"
          cancelHref="/admin/sessions"
          onSubmit={jest.fn()}
        />,
      );

      expect(screen.getByLabelText("Fuseau horaire")).toHaveValue("America/New_York");
    });
  });
});
