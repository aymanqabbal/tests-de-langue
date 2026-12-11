import type { ReactNode } from "react";
import { Card } from "./card";

/** Stands in for a list with nothing to show */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card className="items-center gap-3 border border-dashed border-zinc-300 px-4 py-10 text-center ring-0">
      <p className="font-medium text-zinc-800">{title}</p>
      {children}
    </Card>
  );
}
