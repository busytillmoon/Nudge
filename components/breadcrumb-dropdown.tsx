"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Check } from "@/components/icons";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Option for a breadcrumb dropdown. Each option links to a route.
 */
export type BreadcrumbDropdownOption = {
  label: string;
  href: string;
};

export type BreadcrumbDropdownProps = {
  /** Parent/section label shown on the trigger (e.g. "Competitors") */
  label: string;
  /** Nested options to show in the dropdown (e.g. Performance, Audience) */
  options: BreadcrumbDropdownOption[];
  /** Current pathname to highlight the selected option */
  currentPathname: string;
  /** Optional class names for the trigger */
  className?: string;
};

/**
 * Reusable breadcrumb dropdown for sections with nested routes.
 * Use when a breadcrumb parent has multiple child pages (e.g. Competitors > Performance | Audience).
 *
 * @example
 * // Competitors with Performance and Audience
 * <BreadcrumbDropdown
 *   label="Competitors"
 *   options={[
 *     { label: "Performance", href: "/competitors/performance" },
 *     { label: "Audience", href: "/competitors/audience" },
 *   ]}
 *   currentPathname={pathname}
 * />
 *
 * @example
 * // Saved by You with Folders and Lists (for future use)
 * <BreadcrumbDropdown
 *   label="Saved by You"
 *   options={[
 *     { label: "Folders", href: "/saved-by-you/folders" },
 *     { label: "Lists", href: "/saved-by-you/lists" },
 *   ]}
 *   currentPathname={pathname}
 * />
 */
export function BreadcrumbDropdown({
  label,
  options,
  currentPathname,
  className,
}: BreadcrumbDropdownProps) {
  const selectedOption = options.find(
    (opt) =>
      currentPathname === opt.href || currentPathname.startsWith(`${opt.href}/`)
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex items-center gap-1 outline-none ring-0 focus:ring-0 focus:ring-offset-0",
          "text-tertiary-text hover:text-primary-text transition-colors",
          className
        )}
      >
        <span>{label}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={4}
        className="min-w-[160px] rounded-lg border border-subtle-border bg-secondary-bg py-1 shadow-lg"
      >
        {options.map((option) => {
          const isSelected = selectedOption?.href === option.href;
          return (
            <DropdownMenuItem key={option.href} asChild>
              <Link
                href={option.href}
                className={cn(
                  "flex cursor-pointer items-center gap-2 px-3 py-2 text-xs outline-none",
                  "text-secondary-text hover:bg-tertiary-bg hover:text-primary-text",
                  isSelected && "font-medium text-red"
                )}
              >
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-red" />
                )}
                {!isSelected && <span className="w-4" />}
                {option.label}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
