"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  // SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectTrigger } from "@radix-ui/react-select";
import { truncateText } from "@/lib/helper";
import { cn } from "@/lib/utils";
import { ArrowUpDown, Check, ChevronDown } from "@/components/icons";
import { LucideIcon } from "@/components/icons";
import { ReactNode } from "react";

export type DropdownOption = {
  value: string;
  label: string;
  selectedLabel?: string;
};

interface DropdownProps {
  value?: string;
  onValueChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  className?: string;
  icon?: LucideIcon;
  iconAssetSrc?: string;
  iconOnly?: boolean;
  showChevron?: boolean;
  truncateAt?: number;
  hideLabel?: boolean;
  mobileIconOnly?: boolean;
}

export function DropdownButton({
  className,
  icon: Icon = ArrowUpDown,
  iconAssetSrc,
  iconOnly,
  mobileIconOnly = false,
  showChevron = false,
  children,
  style,
  ...rest
}: {
  children: ReactNode;
  icon?: LucideIcon;
  iconAssetSrc?: string;
  iconOnly?: boolean;
  mobileIconOnly?: boolean;
  showChevron?: boolean;
} & React.ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "table-chip flex h-8 w-full select-none items-center justify-between rounded-full px-3 text-[13px] font-body font-medium leading-4 text-secondary-text",
        "placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 [&_span]:whitespace-nowrap [&_span]:truncate",
        iconOnly && "h-8 w-8 justify-center p-0 [&>svg:last-child]:hidden",
        mobileIconOnly &&
          "h-8 w-8 justify-center p-0 sm:h-8 sm:w-auto sm:justify-between sm:px-3",
        className,
      )}
      style={{ fontSize: "13px", lineHeight: "16px", ...style }}
      {...rest}
    >
      {iconOnly ? (
        <div className="shrink-0 flex items-center justify-center">
          {iconAssetSrc ? (
            <span
              aria-hidden="true"
              className="h-4 w-4 shrink-0 bg-current text-tertiary-text"
              style={{
                maskImage: `url(${iconAssetSrc})`,
                WebkitMaskImage: `url(${iconAssetSrc})`,
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                maskPosition: "center",
                WebkitMaskPosition: "center",
                maskSize: "16px 16px",
                WebkitMaskSize: "16px 16px",
              }}
            />
          ) : (
            <Icon className="w-4 h-4 text-tertiary-text" />
          )}
        </div>
      ) : (
        <>
          <div
            className={cn(
              "flex min-w-0 flex-1 items-center gap-[6px] text-[13px] leading-4",
              mobileIconOnly && "flex-none sm:flex-1"
            )}
            style={{ fontSize: "13px", lineHeight: "16px" }}
          >
            {iconAssetSrc ? (
              <span
                aria-hidden="true"
                className="h-4 w-4 shrink-0 bg-current text-secondary-text"
                style={{
                  maskImage: `url(${iconAssetSrc})`,
                  WebkitMaskImage: `url(${iconAssetSrc})`,
                  maskRepeat: "no-repeat",
                  WebkitMaskRepeat: "no-repeat",
                  maskPosition: "center",
                  WebkitMaskPosition: "center",
                  maskSize: "16px 16px",
                  WebkitMaskSize: "16px 16px",
                }}
              />
            ) : (
              <Icon className="h-4 w-4 shrink-0 text-secondary-text" />
            )}

            <span className={cn(mobileIconOnly && "hidden sm:inline")}>{children}</span>
          </div>
          {showChevron && (
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-tertiary-text",
                mobileIconOnly && "hidden sm:block"
              )}
            />
          )}
        </>
      )}
    </button>
  );
}

export default function Dropdown({
  value,
  onValueChange,
  options,
  placeholder = "Select",
  className,
  icon: Icon = ArrowUpDown,
  iconAssetSrc,
  iconOnly = false,
  showChevron = false,
  truncateAt = 22,
  hideLabel = false,
  mobileIconOnly = false,
}: DropdownProps) {
  const selectedOption = options.find((opt) => opt.value === value);
  const displayLabel =
    selectedOption?.selectedLabel || selectedOption?.label || placeholder;

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger asChild>
        <DropdownButton
          icon={Icon}
          iconAssetSrc={iconAssetSrc}
          iconOnly={iconOnly}
          mobileIconOnly={mobileIconOnly}
          showChevron={showChevron}
          className={className}
          aria-label={mobileIconOnly ? `${placeholder} ${displayLabel}` : undefined}
        >
          <SelectValue asChild>
            <span
              className="font-body font-medium text-current"
              style={{ fontSize: "13px", lineHeight: "16px" }}
            >
              {truncateText(displayLabel, truncateAt)}
            </span>
          </SelectValue>
        </DropdownButton>
      </SelectTrigger>
      <SelectContent className={cn("w-full border-subtle-border bg-primary-card text-primary-text shadow-[var(--shadow-md)]", hideLabel ? "rounded-[22px] p-1.5" : "rounded-lg")}>
        <SelectGroup>
          {/* Header */}
          {!hideLabel && (
            <SelectLabel className="flex items-center gap-2 px-2 py-2.5 text-tertiary-text font-normal text-sm">
              <Icon className="w-3 h-3 text-tertiary-text" />
              {placeholder}
            </SelectLabel>
          )}
          {options.map((option) => {
            const isSelected = value === option.value;
            return (
              <SelectItem
                key={option.value}
                value={option.value}
                className={cn(
                  "w-full cursor-pointer [&>span:first-child]:hidden",
                  hideLabel
                    ? cn(
                        "rounded-[16px] px-3 py-2 text-[13px] font-body font-medium leading-4 focus:bg-transparent hover:bg-transparent",
                        isSelected
                          ? "bg-[color-mix(in_srgb,var(--table-chip-bg)_78%,white_22%)] text-primary-text"
                          : "text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)] hover:text-primary-text"
                      )
                    : cn(
                        "px-2 py-2 text-sm rounded-md focus:bg-transparent hover:bg-transparent !pl-2",
                        isSelected ? "text-red font-normal" : "text-primary-text font-normal"
                      ),
                )}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={cn(
                      hideLabel ? "" : "hover:text-red",
                      !hideLabel && (isSelected ? "text-red" : "text-primary-text"),
                    )}
                  >
                    {option.label}
                  </span>
                  {hideLabel && isSelected && (
                    <Check className="h-3.5 w-3.5 text-primary-text" />
                  )}
                </div>
              </SelectItem>
            );
          })}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
