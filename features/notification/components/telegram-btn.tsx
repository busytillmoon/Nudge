import { BotIcon } from "@/components/icons/bot-icon";
import { useToast } from "@/hooks/use-toast";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { cn } from "@/lib/utils";
import { PlusIcon } from "@/components/icons";

function TelegramBtn() {
  const { isAuthenticated, login, isProcessing, getTwitterHandle } =
    useTwitterDatabaseSync();

  const { toast } = useToast();

  const handleTelegramJoin = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Login Required",
        description:
          "Please login with 𝕏 to get quest and campaign notifications",
        duration: 3000,
      });
      login();
      return;
    }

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

      const telegramBotUrl = `https://t.me/dopamynfunbot?start=${encryptedText}`;
      window.open(telegramBotUrl, "_blank");

      toast({
        title: "Redirecting to Telegram",
        description: "Opening Telegram bot in a new tab...",
        duration: 2000,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to prepare secure connection. Please try again.",
        duration: 3000,
      });
    }
  };

  return (
    <button
      disabled={isProcessing}
      className={cn(
        "flex w-full items-center justify-start gap-2.5 rounded-[16px] px-3 py-2.5 text-left text-[13px] font-medium text-red transition-colors hover:bg-red/10",
        isProcessing && "opacity-70 cursor-not-allowed"
      )}
      onClick={handleTelegramJoin}
    >
      <BotIcon className="text-red" />

      <span className="flex-1 text-[13px] font-medium text-red">
        Add bot to Telegram
      </span>

      <PlusIcon className="size-[1em] text-red/70" />
    </button>
  );
}

export { TelegramBtn };
