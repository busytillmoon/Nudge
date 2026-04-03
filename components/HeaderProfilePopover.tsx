"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Settings, Sun, User } from "@/components/icons";
import CircularProgressImage from "@/components/circular-progress-image";
import { getHeaderThemeToggleConfig, resolveHeaderTheme } from "@/components/new-header-theme";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { cn } from "@/lib/utils";

type HeaderProfilePopoverProps = {
  triggerClassName?: string;
  triggerSize?: number;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  contentClassName?: string;
};

export default function HeaderProfilePopover({
  triggerClassName,
  triggerSize = 36,
  side = "bottom",
  align = "end",
  sideOffset = 10,
  contentClassName,
}: HeaderProfilePopoverProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { resolvedTheme, theme, setTheme } = useTheme();
  const {
    isAuthenticated,
    getDisplayName,
    getProfileImage,
  } = useTwitterDatabaseSync();
  const { completionPercentage: profileCompleteness } = useProfileCompletion();
  const activeTheme = resolveHeaderTheme(theme, resolvedTheme);
  const themeToggleConfig = getHeaderThemeToggleConfig(activeTheme);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className={cn(
            "inline-flex items-center justify-center rounded-full",
            triggerClassName
          )}
        >
          <CircularProgressImage
            size={triggerSize}
            progress={profileCompleteness}
            imageSrc={getProfileImage()}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        className={cn(
          "dropdown-surface !w-[248px] overflow-hidden rounded-[22px] border border-[var(--table-chip-border)] p-1.5 text-primary-text shadow-[var(--shadow-md)]",
          contentClassName
        )}
        side={side}
        align={align}
        sideOffset={sideOffset}
      >
        <div className="rounded-[16px] px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <CircularProgressImage
              progress={profileCompleteness}
              size={40}
              strokeWidth={2}
              imageSrc={getProfileImage()}
            />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-5 text-primary-text">
                {getDisplayName()}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-0.5 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              router.push("/my-profile");
            }}
            className="flex w-full items-center gap-2.5 rounded-[16px] px-3 py-2.5 text-left text-sm font-medium text-primary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]"
          >
            <User className="h-[18px] w-[18px] text-secondary-text" />
            <span>My Profile</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              router.push("/settings?tab=general");
            }}
            className="flex w-full items-center gap-2.5 rounded-[16px] px-3 py-2.5 text-left text-sm font-medium text-primary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]"
          >
            <Settings className="h-[18px] w-[18px] text-secondary-text" />
            <span>Account settings</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme(themeToggleConfig.nextTheme)}
            className="flex w-full items-center gap-2.5 rounded-[16px] px-3 py-2.5 text-left text-sm font-medium text-primary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]"
          >
            {themeToggleConfig.isDarkTheme ? (
              <Sun className="h-[18px] w-[18px] text-yellow" />
            ) : (
              <Moon className="h-[18px] w-[18px] text-secondary-text" />
            )}
            <span>{themeToggleConfig.label}</span>
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
