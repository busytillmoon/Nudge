"use client";

import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { TgIcon } from "@/public/icons/TgIcon";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";

const SESSION_KEY = "tg_toast_shown";

export default function TelegramBotJoin() {
  const { toast } = useToast();
  const { isAuthenticated, login, getTwitterHandle } =
    useTwitterDatabaseSync();

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) return;
    sessionStorage.setItem(SESSION_KEY, "1");

    const handleGetNotifications = async () => {
      if (!isAuthenticated) {
        login();
        return;
      }
      const twitterHandle = getTwitterHandle();
      if (!twitterHandle) return;
      try {
        const response = await fetch("/api/encrypt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: twitterHandle }),
        });
        if (!response.ok) throw new Error();
        const { encryptedText } = await response.json();
        window.open(`https://t.me/dopamynfunbot?start=${encryptedText}`, "_blank");
      } catch {
        // silently fail — user can retry from profile
      }
    };

    toast({
      duration: 10000,
      // override padding and force close button always visible + centered
      className:
        "p-4 pr-10 cursor-pointer [&>button:last-child]:opacity-100 [&>button:last-child]:top-1/2 [&>button:last-child]:-translate-y-1/2 [&>button:last-child]:right-3",
      onClick: handleGetNotifications,
      description: (
        <div className="flex items-center gap-3 w-full">
          {/* Telegram logo chip */}
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#29a9eb] shrink-0">
            <TgIcon className="w-5 h-5 text-white" />
          </span>
          {/* Text */}
          <div className="min-w-0">
            <p className="font-semibold text-sm text-primary-text leading-tight">
              Stay Updated on Campaigns
            </p>
            <p className="text-xs text-secondary-text mt-0.5 leading-snug">
              Get instant notifications about new campaigns and more
            </p>
          </div>
        </div>
      ),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
