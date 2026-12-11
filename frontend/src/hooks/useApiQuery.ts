"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { type ApiError, toApiError } from "@/lib/api/errors";

export type ApiQuery<T> = {
  /** Latest data received: kept while the next request runs, so lists don't flash */
  data: T | undefined;
  /** Why the current request failed */
  error: ApiError | null;
  /** A request is running (first load, new params or refetch) */
  isFetching: boolean;
  refetch: () => void;
};

type Settled<T> = {
  key: string;
  data: T | undefined;
  error: ApiError | null;
};

/**
 * Loads data from the API and reloads it when `params` change (compared by
 * value). Starting a request aborts the previous one, so a slow answer for
 * page 2 can't replace the answer for page 3 the user asked for afterwards.
 */
export function useApiQuery<P, T>(
  fetcher: (params: P, signal: AbortSignal) => Promise<T>,
  params: P,
): ApiQuery<T> {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const key = `${JSON.stringify(params)}#${version}`;

  // Always calls the latest fetcher and params without being an effect dependency
  const load = useEffectEvent((signal: AbortSignal) => fetcher(params, signal));

  useEffect(() => {
    const controller = new AbortController();
    let current = true;

    load(controller.signal).then(
      (data) => {
        if (current) {
          setSettled({ key, data, error: null });
        }
      },
      (error: unknown) => {
        const apiError = toApiError(error);
        if (current && apiError.code !== "aborted") {
          setSettled((previous) => ({ key, data: previous?.data, error: apiError }));
        }
      },
    );

    return () => {
      current = false;
      controller.abort();
    };
  }, [key]);

  const refetch = useCallback(() => setVersion((value) => value + 1), []);
  const isCurrent = settled?.key === key;

  return {
    data: settled?.data,
    error: isCurrent ? settled.error : null,
    isFetching: !isCurrent,
    refetch,
  };
}
