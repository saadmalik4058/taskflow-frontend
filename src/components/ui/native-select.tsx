// components/ui/native-select.tsx — accessible native <select> with a leading label
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  wrapperClassName?: string;
}

export function NativeSelect({ label, wrapperClassName, className, children, ...props }: NativeSelectProps) {
  return (
    <label
      className={cn(
        "relative inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface pl-3.5 pr-9 text-[13px] font-semibold text-ink",
        "focus-within:ring-2 focus-within:ring-brand hover:border-brand",
        wrapperClassName
      )}
    >
      <span className="font-medium text-ink-muted">{label}</span>
      <select
        {...props}
        className={cn("h-11 cursor-pointer appearance-none bg-transparent pr-1 font-semibold text-ink focus:outline-none", className)}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
    </label>
  );
}
