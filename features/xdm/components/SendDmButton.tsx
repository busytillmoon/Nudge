"use client";

import { useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { MessageSquare } from "@/components/icons";
import { SendDmDialog } from "./SendDmDialog";
import { useXdmStatus } from "../api";

interface SendDmButtonProps {
  recipientHandle: string;
}

export function SendDmButton({ recipientHandle }: SendDmButtonProps) {
  const [open, setOpen] = useState(false);
  const { data: status } = useXdmStatus();

  const isConnected = status?.dm_connected ?? false;
  const needsReconnect = status?.needs_reconnect ?? false;

  return (
    <>
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant="link"
              className="text-xs p-1.5 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(true);
              }}
            >
              <MessageSquare className="size-3" />
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            {isConnected
              ? `Send DM to @${recipientHandle}`
              : needsReconnect
                ? "Reconnect 𝕏 for DMs to renew your token"
                : "Connect 𝕏 for DMs first"}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <SendDmDialog
        open={open}
        onOpenChange={setOpen}
        defaultRecipient={recipientHandle}
      />
    </>
  );
}
