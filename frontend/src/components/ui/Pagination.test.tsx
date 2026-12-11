import { render, screen } from "@testing-library/react";
import { Pagination, pageItems } from "./Pagination";

const hrefFor = (page: number) => `/reservations?page=${page}`;

describe("pageItems", () => {
  it.each([
    [1, 3, [1, 2, 3]],
    [5, 10, [1, "gap", 4, 5, 6, "gap", 10]],
    // A single hidden page is shown rather than replaced by a gap
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
  ])("page %d of %d", (page, totalPages, items) => {
    expect(pageItems(page, totalPages)).toEqual(items);
  });
});

describe("Pagination", () => {
  it("links the pages around the current one", () => {
    render(<Pagination page={5} totalPages={10} hrefFor={hrefFor} />);

    expect(screen.getByRole("link", { name: "Page 5" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Précédent/ })).toHaveAttribute("href", "/reservations?page=4");
    expect(screen.getByRole("link", { name: /Suivant/ })).toHaveAttribute("href", "/reservations?page=6");
  });

  it("has no previous page on the first one", () => {
    render(<Pagination page={1} totalPages={3} hrefFor={hrefFor} />);

    expect(screen.queryByRole("link", { name: /Précédent/ })).not.toBeInTheDocument();
  });
});
