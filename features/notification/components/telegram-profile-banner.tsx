"use client";

import { cn } from "@/lib/utils";
import { ArrowUpDown, BotIcon } from "@/components/icons";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/lib/auth/context/user-context";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function TelegramProfileBanner() {
  const { isAuthenticated, login, getTwitterHandle } = useTwitterDatabaseSync();
  const { toast } = useToast();
  const { user } = useUser();

  const handleTelegramJoin = async () => {
    if (!isAuthenticated) {
      // User not logged in, ask to login first
      toast({
        title: "Login Required",
        description:
          "Please login with 𝕏 to get quest and campaign notifications",
        duration: 3000,
      });
      login();
      return;
    }

    // User is authenticated, get their x_handle and redirect to telegram bot
    const twitterHandle = getTwitterHandle();

    if (!twitterHandle) {
      toast({
        title: "Error",
        description:
          "Unable to get your 𝕏 handle. Please try logging in again.",
        duration: 3000,
      });
      return;
    }

    try {
      // Encrypt the x_handle using the API route
      const response = await fetch("/api/encrypt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: twitterHandle }),
      });

      if (!response.ok) {
        throw new Error("Failed to encrypt handle");
      }

      const { encryptedText } = await response.json();

      // Redirect to telegram bot with encrypted handle as start parameter
      const telegramBotUrl = `https://t.me/dopamynfunbot?start=${encryptedText}`;
      window.open(telegramBotUrl, "_blank");

      toast({
        title: "Redirecting to Telegram",
        description: "Opening Telegram bot in a new tab...",
        duration: 2000,
      });
    } catch (error) {
      console.error("Failed to encrypt handle:", error);
      toast({
        title: "Error",
        description: "Failed to prepare secure connection. Please try again.",
        duration: 3000,
      });
    }
  };

  return (
    <div
      onClick={handleTelegramJoin}
      className={cn(
        "flex w-full cursor-pointer items-center justify-start gap-2.5 rounded-[16px] px-3 py-2.5 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]"
      )}
    >
      <span className="inline-block size-4">
        <BotIcon className="size-[1em] text-secondary-text" />
      </span>

      <span className="flex-1 text-[13px] font-medium text-primary-text">
        {user?.tg_username ? `@${user.tg_username}` : "Add bot to Telegram"}
      </span>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <ArrowUpDown className="size-[1em] text-secondary-text" />
            </span>
          </TooltipTrigger>
          <TooltipContent side="top">Switch to another telegram</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

export default TelegramProfileBanner;
