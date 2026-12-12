"use client";

import { CheckIcon, CircleAlertIcon } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { cx } from "@/lib/utils/cx";
import { Button } from "./button";

export type ToastMessage = { variant: "success" | "destructive"; text: string };

/** How long the toast takes to leave, the same as its exit animation */
const EXIT_MS = 150;
/** A confirmation goes away by itself, an error stays until it is closed */
const CONFIRMATION_MS = 5000;

/** A message pinned to the bottom of the screen. Set `message` to null to close it: it fades out first. */
export function Toast({ message, onClose }: { message: ToastMessage | null; onClose: () => void }) {
  // The last message stays on screen while the toast leaves
  const [shown, setShown] = useState(message);
  if (message && (message.text !== shown?.text || message.variant !== shown.variant)) {
    setShown(message);
  }
  const leaving = message === null && shown !== null;

  useEffect(() => {
    if (!leaving) {
      return;
    }
    const timer = setTimeout(() => setShown(null), EXIT_MS);

    return () => clearTimeout(timer);
  }, [leaving]);

  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (message?.variant !== "success") {
      return;
    }
    const timer = setTimeout(close, CONFIRMATION_MS);

    return () => clearTimeout(timer);
  }, [message?.variant, message?.text]);

  if (!shown) {
    return null;
  }
  const failed = shown.variant === "destructive";

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center">
      <div
        // Only errors interrupt screen readers
        role={failed ? "alert" : "status"}
        data-state={leaving ? "closed" : "open"}
        className={cx(
          "pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl bg-zinc-900 py-2 pr-2 pl-3.5 text-sm text-zinc-50 shadow-lg shadow-zinc-900/15",
          "data-open:animate-in data-open:duration-200 data-open:ease-out data-open:fade-in-0 data-open:slide-in-from-bottom-2",
          "data-closed:animate-out data-closed:duration-150 data-closed:ease-in data-closed:fill-mode-forwards data-closed:fade-out-0 data-closed:slide-out-to-bottom-1",
        )}
      >
        {failed ? (
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0 text-red-400" />
        ) : (
          <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-emerald-400" />
        )}
        {shown.text}
        <Button
          variant="ghost"
          size="sm"
          className="ml-1 text-zinc-400 hover:bg-white/10 hover:text-zinc-50"
          onClick={onClose}
        >
          Fermer
        </Button>
      </div>
    </div>
  );
}
