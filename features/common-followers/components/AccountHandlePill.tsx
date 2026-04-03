"use client";

import { X } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type AccountPillVariant = "blue" | "green" | "yellow";

const ACCOUNT_PILL_VARIANTS: AccountPillVariant[] = ["blue", "green", "yellow"];

function getAccountPillVariant(handle: string): AccountPillVariant {
  let hash = 0;
  for (let i = 0; i < handle.length; i += 1) {
    hash = (hash * 31 + handle.charCodeAt(i)) >>> 0;
  }
  return ACCOUNT_PILL_VARIANTS[hash % ACCOUNT_PILL_VARIANTS.length];
}

interface AccountHandlePillProps {
  handle: string;
  onRemove?: (handle: string) => void;
  className?: string;
}

export function AccountHandlePill({
  handle,
  onRemove,
  className,
}: AccountHandlePillProps) {
  const normalizedHandle = handle.trim().replace(/^@/, "").toLowerCase();
  const variant = getAccountPillVariant(normalizedHandle);

  return (
    <Badge
      variant={variant}
      className={cn(
        "h-auto max-w-full gap-1 rounded-full border px-2 py-1 text-xs font-medium",
        className
      )}
    >
      <span className="truncate">@{normalizedHandle}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={() => onRemove(normalizedHandle)}
          className="inline-flex items-center rounded-full p-0.5 text-current/70 transition-colors hover:bg-black/10 hover:text-current"
          aria-label={`Remove @${normalizedHandle}`}
        >
          <X className="h-3 w-3" />
        </button>
      ) : null}
    </Badge>
  );
}

