// components/ui/segmented.tsx — pill-style single choice control
"use client";

import { cn } from "@/lib/utils";

interface Option<T extends string> {
  value: T;
  label: React.ReactNode;
}

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  label: string;
  /** "tab" for navigation-like switches, "radio" for form fields. */
  kind?: "tab" | "radio";
  className?: string;
  disabled?: boolean;
  fill?: boolean;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  kind = "radio",
  className,
  disabled,
  fill,
}: SegmentedProps<T>) {
  return (
    <div
      role={kind === "tab" ? "tablist" : "radiogroup"}
      aria-label={label}
      className={cn("flex gap-0.5 rounded-xl bg-[#EEEEF6] p-1", fill ? "w-full" : "w-fit", className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role={kind === "tab" ? "tab" : "radio"}
            aria-selected={kind === "tab" ? active : undefined}
            aria-checked={kind === "radio" ? active : undefined}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] px-3.5 text-[13px] transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
              fill && "flex-1",
              active
                ? "bg-surface font-bold text-brand shadow-[0_1px_2px_rgba(20,18,43,0.1)]"
                : "font-semibold text-[#4A4866] hover:text-ink"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
