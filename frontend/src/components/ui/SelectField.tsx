import { useId, type ComponentProps } from "react";
import { cx } from "@/lib/utils/cx";
import { controlClassName } from "./field-styles";

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
};

export function SelectField({ label, id, className, children, ...selectProps }: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={selectId} className="block text-sm font-medium text-zinc-800">
        {label}
      </label>
      <select id={selectId} className={controlClassName(false)} {...selectProps}>
        {children}
      </select>
    </div>
  );
}
