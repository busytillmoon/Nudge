import React, { useEffect, useState, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Quest } from "@/lib/types";
import { Trophy, ArrowUpRight } from "@/components/icons";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/lib/auth/context/user-context";
import { APP_URL } from "@/lib/constants";

interface QuestCelebrationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quest: Quest | null;
}

export function CelebrationModal({
  open,
  onOpenChange,
  quest,
}: QuestCelebrationModalProps) {
  const [showModal, setShowModal] = useState(open);
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const { user } = useUser();
  const domain = APP_URL ;
  useEffect(() => {
    setShowModal(open);
  }, [open]);

  if (!quest) return null;

  // For custom campaigns, use the actual user reward if available, otherwise fall back to equal distribution
  const rewardAmount = quest.user_reward
    ? quest.user_reward.toFixed(2)
    : (
        quest.reward_pool / quest.total_users_to_reward
      ).toFixed(2);

  const handleShareOnX = useCallback(async () => {
    const amount = Number(rewardAmount).toFixed(2);
    const title = quest.title || "a campaign";

    let copiedImage = false;
    const referralCode: string | undefined = user?.referral_code || undefined;

    if (
      typeof window !== "undefined" &&
      "clipboard" in navigator &&
      (window as any).ClipboardItem
    ) {
      try {
        const origin = window.location.origin;
        // Prefer personalized referral OG image when referral code is available
        const imageUrl = referralCode
          ? `${origin}/api/og?referral_code=${encodeURIComponent(referralCode)}`
          : `${origin}/api/og`;
        const res = await fetch(imageUrl);
        if (res.ok) {
          const blob = await res.blob();
          const data = new (window as any).ClipboardItem({ [blob.type]: blob });
          await (navigator as any).clipboard.write([data]);
          copiedImage = true;
          toast({
            title: "Image copied",
            description:
              "When 𝕏 opens, paste the image into your tweet before posting.",
          });
        }
      } catch (err) {
        console.warn("Failed to copy celebration image to clipboard", err);
      }
    }

    if (!copiedImage) {
      toast({
        title: "Share on 𝕏",
        description:
          "We couldn't copy the image automatically. You can still post the tweet and add any image you like.",
      });
    }

    // Small delay so the user can see the toast before X opens
    await new Promise((resolve) => setTimeout(resolve, 1200));

    const referralUrl = referralCode
      ? `${domain}?referral_code=${encodeURIComponent(referralCode)}`
      : undefined;

    const tweetText = referralUrl
      ? `I just earned ${amount} USDC for "${title}" on @dopamyn_fun \n\nJoin via my link and get rewards: ${referralUrl}`
      : `I just earned ${amount} USDC for "${title}" on @dopamyn_fun `;
    const url = `https://x.com/intent/tweet?text=${encodeURIComponent(
      tweetText
    )}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank");
    }
  }, [rewardAmount, quest.title, toast]);

  return (
    <Dialog open={showModal} onOpenChange={onOpenChange}>
      <DialogContent className="bg-primary-card border border-red shadow-[0_0_40px_rgba(243,140,140,0.45)] max-w-md sm:max-w-lg">
        <div className="flex flex-col items-center justify-center text-center gap-5 py-4">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-bg border border-red">
            <Trophy className="w-7 h-7 text-red" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-semibold text-primary-text">
              Campaign Completed!
            </h3>
            <p className="text-sm sm:text-base text-tertiary-text">
              You earned{" "}
              <span className="font-semibold text-primary-text">
                {Number(rewardAmount).toFixed(2)} USDC
              </span>{" "}
              for{" "}
              <span className="font-semibold text-primary-text">
                &quot;{quest.title}&quot;
              </span>
              !
            </p>
          </div>

          <Badge className="bg-red-bg text-primary-text border-red font-medium rounded-full px-5 py-2 text-base">
            Earned {Number(rewardAmount).toFixed(2)}
            <Trophy className="ml-2 w-4 h-4 text-red" />
          </Badge>

          <Button
            size="lg"
            onClick={handleShareOnX}
          >
            Share on 𝕏
            <ArrowUpRight className="w-4 h-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
