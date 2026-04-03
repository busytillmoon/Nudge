"use client";

import { X, Plus } from "@/components/icons";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface SelectablePillProps {
    label: string;
    icon?: ReactNode;
    selected?: boolean;
    onClick?: () => void;
    disabled?: boolean;
    className?: string;
    showCross?: boolean;
}

export function SelectablePill({
    label,
    icon,
    selected = false,
    onClick,
    disabled = false,
    className,
    showCross = true,
}: SelectablePillProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-pressed={selected}
            className={cn(
                "group inline-flex items-center gap-1 rounded-full border px-3 py-2",
                "bg-secondary-card text-sm leading-4 font-medium",
                "shadow-[0_12px_20px_rgba(0,0,0,0.03)] transition-colors",
                "[&_svg]:h-[13px] [&_svg]:w-[13px]",
                "focus:outline-none focus:ring-2 focus:ring-red/30 focus:ring-offset-2",
                selected
                    ? [
                        "border-red text-red",
                        "hover:bg-secondary-card",
                    ]
                    : [
                        "border-subtle-border text-secondary-text",
                        "hover:border-[color:color-mix(in_srgb,var(--primary-text)_14%,transparent)] hover:text-primary-text",
                    ],
                disabled && "opacity-50 cursor-not-allowed",
                className
            )}
        >
            {icon && (
                <span
                    className={cn(
                        selected ? "text-red" : "text-secondary-text group-hover:text-primary-text"
                    )}
                >
                    {icon}
                </span>
            )}
            <span className="whitespace-nowrap">{label}</span>
            {showCross && (
                selected ? (
                    <X className="h-[13px] w-[13px] transition-colors" />
                ) : (
                    <Plus className="h-[13px] w-[13px] text-secondary-text transition-colors group-hover:text-primary-text" />
                )
            )}
        </button>
    );
}
