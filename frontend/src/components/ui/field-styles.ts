import { cx } from "@/lib/utils/cx";

/** Look shared by text inputs and selects */
export function controlClassName(hasError: boolean): string {
  return cx(
    "block h-10 w-full min-w-0 rounded-lg border bg-white px-3 text-sm text-zinc-900 shadow-xs",
    "focus:outline-2 focus:-outline-offset-1 focus:outline-blue-700",
    hasError ? "border-red-500" : "border-zinc-300",
  );
}
