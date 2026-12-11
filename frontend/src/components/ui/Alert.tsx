import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";

const TONES = {
  error: "border-red-200 bg-red-50 text-red-800",
  info: "border-blue-200 bg-blue-50 text-blue-800",
  success: "border-green-200 bg-green-50 text-green-800",
};

type AlertProps = {
  tone?: keyof typeof TONES;
  children: ReactNode;
};

export function Alert({ tone = "error", children }: AlertProps) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-lg border px-4 py-3 text-sm", TONES[tone])}>
      {children}
    </div>
  );
}
