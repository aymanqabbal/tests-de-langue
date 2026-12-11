import { useId, type ComponentProps } from "react";
import { cx } from "@/lib/utils/cx";
import { Label } from "./label";
import { NativeSelect } from "./native-select";

type SelectFieldProps = Omit<ComponentProps<"select">, "size"> & {
  label: string;
  error?: string;
  hint?: string;
};

/** Labelled select with its hint and error message wired for screen readers */
export function SelectField({ label, error, hint, id, className, children, ...selectProps }: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const hintId = `${selectId}-hint`;
  const errorId = `${selectId}-error`;
  const describedBy = cx(hint && hintId, error && errorId) || undefined;

  return (
    <div className={cx("space-y-1.5", className)}>
      <Label htmlFor={selectId} className="text-zinc-800">
        {label}
      </Label>
      <NativeSelect
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="w-full"
        {...selectProps}
      >
        {children}
      </NativeSelect>
      {hint ? (
        <p id={hintId} className="text-xs text-zinc-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
