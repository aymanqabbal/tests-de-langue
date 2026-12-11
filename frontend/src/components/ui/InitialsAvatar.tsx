import { cn } from "cn";

/** The first letters of the first and last words: "Jane van Doe" gives "JD" */
function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const kept = words.length > 1 ? [words[0], words[words.length - 1]] : words;

  // Array.from keeps a character outside the basic plane in one piece
  return kept
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
}

/** A circle with someone's initials. Decorative: their name is always next to it. */
export function InitialsAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-semibold text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
