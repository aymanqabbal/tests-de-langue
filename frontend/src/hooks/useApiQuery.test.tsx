import { act, renderHook } from "@testing-library/react";
import { useApiQuery } from "./useApiQuery";

/** A fetcher whose answers the test sends, call by call */
function controlledFetcher() {
  const calls: { signal: AbortSignal; resolve: (data: string) => void }[] = [];
  const fetcher = (_params: { page: number }, signal: AbortSignal) =>
    new Promise<string>((resolve) => calls.push({ signal, resolve }));

  return { fetcher, calls };
}

describe("useApiQuery", () => {
  it("loads the data", async () => {
    const { fetcher, calls } = controlledFetcher();
    const { result } = renderHook(() => useApiQuery(fetcher, { page: 1 }));

    expect(result.current).toMatchObject({ data: undefined, isFetching: true });
    await act(async () => calls[0].resolve("page 1"));

    expect(result.current).toMatchObject({ data: "page 1", error: null, isFetching: false });
  });

  it("keeps the shown data until the latest request answers, and ignores the older ones", async () => {
    const { fetcher, calls } = controlledFetcher();
    const { result, rerender } = renderHook(({ page }) => useApiQuery(fetcher, { page }), {
      initialProps: { page: 1 },
    });
    await act(async () => calls[0].resolve("page 1"));

    rerender({ page: 2 });
    rerender({ page: 3 });
    expect(calls[1].signal.aborted).toBe(true);

    // A late answer for page 2 must not replace page 3
    await act(async () => calls[1].resolve("page 2"));
    expect(result.current).toMatchObject({ data: "page 1", isFetching: true });

    await act(async () => calls[2].resolve("page 3"));
    expect(result.current).toMatchObject({ data: "page 3", isFetching: false });
  });
});
