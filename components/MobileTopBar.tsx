"use client";

import type { MouseEvent, ReactNode } from "react";
import Image from "next/image";
import { useMobileSidebar } from "@/contexts/MobileSidebarContext";
import { dispatchSidebarOpenFromTrigger } from "@/lib/sidebar-state";
import { cn } from "@/lib/utils";

type MobileTopBarProps = {
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
};

type MobileSidebarTriggerButtonProps = {
  className?: string;
  ariaLabel?: string;
};

export function MobileTopBar({
  leftSlot,
  rightSlot,
  className,
}: MobileTopBarProps) {
  return (
    <div
      data-testid="mobile-top-bar"
      className={cn(
        "flex items-center justify-between gap-3 px-4 pt-[max(10px,env(safe-area-inset-top))] pb-4 md:hidden",
        className
      )}
    >
      <div className="flex min-h-11 min-w-11 items-center justify-start">
        {leftSlot}
      </div>
      <div className="flex min-h-11 min-w-11 items-center justify-end">
        {rightSlot}
      </div>
    </div>
  );
}

export function MobileSidebarTriggerButton({
  className,
  ariaLabel = "Toggle menu",
}: MobileSidebarTriggerButtonProps) {
  const { isOpen, setIsOpen } = useMobileSidebar();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    dispatchSidebarOpenFromTrigger("mobile", event.currentTarget);
  };

  return (
    <button
      type="button"
      data-testid="mobile-sidebar-trigger"
      onClick={handleClick}
      aria-label={ariaLabel}
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-full border border-black/8 bg-sidebar-bg text-primary-text shadow-[0_10px_24px_rgba(15,23,42,0.08)] transition-opacity duration-200 dark:border-white/10 dark:bg-sidebar-bg dark:shadow-[0_14px_28px_rgba(0,0,0,0.22)]",
        isOpen && "opacity-0",
        className
      )}
    >
      <Image
        src="/icons/dopamyn-sidebar-20.svg"
        alt=""
        aria-hidden="true"
        width={22}
        height={16}
        className="h-4 w-[22px] shrink-0 opacity-90"
      />
    </button>
  );
}
