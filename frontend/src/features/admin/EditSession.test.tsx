import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockAdapter from "axios-mock-adapter";
import { http } from "@/lib/api/http";
import { testSession } from "@/test/sessions";
import { EditSession } from "./EditSession";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));

const httpMock = new MockAdapter(http);

afterEach(() => {
  httpMock.reset();
});

describe("EditSession", () => {
  it("saves the changes and goes back to the list", async () => {
    const session = testSession({ id: "abc", startsAt: "2999-01-15T08:30:00+00:00" });
    httpMock.onGet("/sessions/abc").reply(200, session);
    httpMock.onPut("/admin/sessions/abc").reply(200, session);
    const events = userEvent.setup();
    render(<EditSession id="abc" />);

    await events.clear(await screen.findByLabelText("Lieu"));
    await events.type(screen.getByLabelText("Lieu"), "Lyon — Part-Dieu");
    await events.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(mockPush).toHaveBeenCalledWith("/admin/sessions?notice=updated");
    expect(JSON.parse(httpMock.history.put[0].data)).toMatchObject({ location: "Lyon — Part-Dieu" });
  });

  it("refuses to edit a session that has started", async () => {
    httpMock.onGet("/sessions/abc").reply(200, testSession({ id: "abc", startsAt: "2020-01-15T08:30:00+00:00" }));

    render(<EditSession id="abc" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Cette session a déjà commencé");
    expect(screen.queryByRole("button", { name: "Enregistrer" })).not.toBeInTheDocument();
  });
});
