"use client";

import { useEffect, useState } from "react";

/** True once `flag` has stayed true for `delayMs`: a quick reload doesn't make the page blink */
export function useDelayedFlag(flag: boolean, delayMs = 300): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (!flag) {
      return;
    }
    const timer = setTimeout(() => setElapsed(true), delayMs);

    return () => {
      clearTimeout(timer);
      setElapsed(false);
    };
  }, [flag, delayMs]);

  return flag && elapsed;
}
