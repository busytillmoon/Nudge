"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from "@/components/ui/dialog";
import { XIcon } from "@/public/icons/XIcon";
import { useState, useEffect } from "react";

interface FollowXPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FollowXPopup({ isOpen, onClose }: FollowXPopupProps) {
  const handleFollow = () => {
    // Open Twitter profile in new tab
    window.open("https://twitter.com/dopamyn_fun", "_blank");
    // Close popup and store dismissal
    handleDismiss();
  };

  const handleDismiss = () => {
    // Store timestamp in localStorage (2 days = 2 * 24 * 60 * 60 * 1000 ms)
    const timestamp = Date.now().toString();
    localStorage.setItem("dopamyn_follow_popup_dismissed", timestamp);
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          handleDismiss();
        }
      }}
    >
      <DialogContent className="sm:max-w-[420px] p-0 bg-white dark:bg-primary-card border border-neutral-border rounded-2xl shadow-xl overflow-hidden">
        {/* Close button in top right */}
        {/* <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 z-10 p-1.5 rounded-full hover:bg-neutral-border/20 transition-colors text-secondary-text hover:text-primary-text"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button> */}

        <div className="px-6 pt-8 pb-6">
          <DialogHeader className="text-center space-y-4">
            {/* X Icon with red theme styling */}
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-bg">
              <XIcon width="40" height="40" className="text-red" />
            </div>

            {/* <DialogTitle className="text-2xl font-bold text-red text-center pt-2 flex items-center justify-center gap-1">
              Follow Us on <XIcon width="24" height="24" className="text-red" />
            </DialogTitle> */}
          </DialogHeader>

          <div className="mt-6 space-y-5">
            <div className="text-center">
              <p className="text-sm text-secondary-text leading-relaxed">
                Get latest updates, and campaign notifications by following{" "}
                <span className="font-semibold text-red">@dopamyn_fun</span> on
                X!
              </p>
            </div>

            <Button
              onClick={handleFollow}
              className="w-full h-11 bg-red hover:bg-red/90 text-white font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
            >
              Follow
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Hook to manage popup visibility - only shows when user is logged in
export function useFollowXPopup(user: any) {
  const [shouldShowPopup, setShouldShowPopup] = useState(false);

  useEffect(() => {
    // Only show popup if user is logged in
    if (!user) {
      return;
    }

    // If user follows dopamyn, don't show popup
    const followsDopamyn =
      (user as any)?.follows_dopamyn === true ||
      (user as any)?.follows_dopamyn === 1 ||
      (user as any)?.follows_dopamyn === "1";

    if (followsDopamyn) {
      return;
    }

    // Check if user has already dismissed the popup
    const dismissedValue = localStorage.getItem(
      "dopamyn_follow_popup_dismissed"
    );

    // Migrate old "true" value to timestamp (for existing users)
    if (dismissedValue === "true") {
      // Set it to current timestamp so they get a fresh 2-day period
      // This respects that they dismissed it before
      localStorage.setItem(
        "dopamyn_follow_popup_dismissed",
        Date.now().toString()
      );
      // Don't show popup immediately - they get the full 2-day grace period
      return;
    }

    if (!dismissedValue) {
      // Never dismissed, show popup after a short delay (3 seconds to let page load)
      const timer = setTimeout(() => {
        setShouldShowPopup(true);
      }, 3000);
      return () => clearTimeout(timer);
    }

    // Check if 2 days have passed since dismissal
    const dismissedTimestamp = parseInt(dismissedValue, 10);
    if (isNaN(dismissedTimestamp)) {
      // Invalid timestamp, show popup
      const timer = setTimeout(() => {
        setShouldShowPopup(true);
      }, 3000);
      return () => clearTimeout(timer);
    }

    const twoDaysInMs = 2 * 24 * 60 * 60 * 1000;
    const timeSinceDismissal = Date.now() - dismissedTimestamp;

    if (timeSinceDismissal >= twoDaysInMs) {
      // 2 days have passed, show popup again
      const timer = setTimeout(() => {
        setShouldShowPopup(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const dismissPopup = () => {
    setShouldShowPopup(false);
  };

  return {
    shouldShowPopup,
    dismissPopup,
  };
}
