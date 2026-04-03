"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ className, checked: controlledChecked, defaultChecked = false, onCheckedChange, disabled, ...props }, ref) => {
    const [internalChecked, setInternalChecked] = React.useState(defaultChecked);
    const isChecked = controlledChecked !== undefined ? controlledChecked : internalChecked;

    return (
      <button
        type="button"
        role="switch"
        aria-checked={isChecked}
        data-state={isChecked ? "checked" : "unchecked"}
        disabled={disabled}
        ref={ref}
        className={cn(
          "peer inline-flex h-[15px] w-[30px] shrink-0 cursor-pointer items-center rounded-full bg-disabled-text transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-2 focus-visible:ring-offset-primary-bg disabled:cursor-default disabled:opacity-50",
          isChecked && "bg-red",
          className
        )}
        onClick={() => {
          const next = !isChecked;
          if (controlledChecked === undefined) setInternalChecked(next);
          onCheckedChange?.(next);
        }}
        {...props}
      >
        <span
          data-state={isChecked ? "checked" : "unchecked"}
          className={cn(
            "pointer-events-none block h-[13px] w-[13px] rounded-full bg-white ring-0 transition-transform",
            isChecked ? "translate-x-[16px]" : "translate-x-[1px]"
          )}
        />
      </button>
    );
  }
);
Switch.displayName = "Switch";

export { Switch };
