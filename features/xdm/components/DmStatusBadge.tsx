"use client";

import type { XdmStatus } from "../types";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, XCircle } from "@/components/icons";

interface DmStatusBadgeProps {
  status: XdmStatus | undefined;
  compact?: boolean;
}

export function DmStatusBadge({ status, compact = false }: DmStatusBadgeProps) {
  if (!status) {
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <XCircle className="h-3 w-3" />
        {!compact && "Not connected"}
      </Badge>
    );
  }

  if (!status.dm_connected) {
    return (
      <div className="flex items-center gap-2">
        <Badge
          variant="outline"
          className={
            status.needs_reconnect
              ? "gap-1 text-amber-500 border-amber-500/30"
              : "gap-1 text-muted-foreground"
          }
        >
          {status.needs_reconnect ? (
            <AlertTriangle className="h-3 w-3" />
          ) : (
            <XCircle className="h-3 w-3" />
          )}
          {!compact && (status.needs_reconnect ? "Reconnect Required" : "DM not connected")}
        </Badge>
        {!compact && status.needs_reconnect && (
          <span className="text-xs text-muted-foreground">
            Reconnect your X account to resume sending DMs
          </span>
        )}
      </div>
    );
  }

  const accountCount = status.accounts.length;

  return (
    <div className="flex items-center gap-2">
      <Badge variant="outline" className="gap-1 text-green-400 border-green-400/30">
        <CheckCircle2 className="h-3 w-3" />
        {!compact && (
          accountCount > 1
            ? `${accountCount} Accounts Connected`
            : "DM Connected"
        )}
      </Badge>
      {!compact && (
        <span className="text-xs text-muted-foreground">
          {status.needs_reconnect && status.reconnect_required_accounts > 0
            ? `${status.reconnect_required_accounts} account${status.reconnect_required_accounts === 1 ? "" : "s"} need reconnect`
            : `${status.total_daily_remaining}/${status.total_daily_limit} DMs remaining today`}
        </span>
      )}
    </div>
  );
}
