import { filtersToSearch, parseSessionFilters } from "./filters";

const parse = (search: string) => parseSessionFilters(new URLSearchParams(search));

describe("session filters in the URL", () => {
  it("reads the filters and writes them back", () => {
    const search = "?page=2&language=de&from=2027-01-01&to=2027-01-31&available=1";

    expect(parse(search)).toEqual({ page: 2, language: "de", from: "2027-01-01", to: "2027-01-31", available: true });
    expect(filtersToSearch(parse(search))).toBe(search);
  });

  it("ignores the values the API would refuse", () => {
    expect(parse("page=1.5&language=xx&from=2027-02-30&available=true")).toEqual({
      page: 1,
      language: undefined,
      from: undefined,
      to: undefined,
      available: false,
    });
  });

  it("drops an end date before the start date", () => {
    expect(parse("from=2027-02-01&to=2027-01-31")).toMatchObject({ from: "2027-02-01", to: undefined });
  });
});
