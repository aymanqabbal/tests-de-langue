import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { TimeField } from "./TimeField";

function Field({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);

  return <TimeField label="Heure" value={value} onChange={setValue} />;
}

const column = (name: string) => screen.getByRole("listbox", { name });

describe("TimeField", () => {
  it("keeps a minute that is off the 5-minute steps", async () => {
    const events = userEvent.setup();
    render(<Field initial="14:37" />);

    await events.click(screen.getByLabelText("Heure"));
    expect(within(column("Minutes")).getByRole("option", { name: "37" })).toHaveAttribute("aria-selected", "true");
    await events.click(within(column("Heures")).getByRole("option", { name: "15" }));

    expect(screen.getByLabelText("Heure")).toHaveTextContent("15:37");
  });

  it("closes once the minute, then the hour, are picked", async () => {
    const events = userEvent.setup();
    render(<Field />);

    await events.click(screen.getByLabelText("Heure"));
    await events.click(within(column("Minutes")).getByRole("option", { name: "30" }));
    await events.click(within(column("Heures")).getByRole("option", { name: "14" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Heure")).toHaveTextContent("14:30");
  });

  it("picks a time with the keyboard", async () => {
    const events = userEvent.setup();
    render(<Field />);

    await events.tab();
    await events.keyboard("{Enter}");
    // The hours open on the morning
    expect(within(column("Heures")).getByRole("option", { name: "09" })).toHaveFocus();

    await events.keyboard("{ArrowDown}{Enter}");
    expect(within(column("Minutes")).getByRole("option", { name: "00" })).toHaveFocus();
    await events.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Heure")).toHaveTextContent("10:30");
    expect(screen.getByLabelText("Heure")).toHaveFocus();
  });
});
