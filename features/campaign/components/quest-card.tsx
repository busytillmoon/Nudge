"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { Quest, QuestDetails } from "@/lib/types";
import {
  Clock,
  Link2,
  Trophy,
  Users,
  MessageSquareIcon,
} from "@/components/icons";
import { useState } from "react";
import { useGradientFromImage } from "@/hooks/useDominantColor";
import { chainIcon, usdChainIcon, truncateText } from "@/lib/helper";
import { QuestTypeBadge } from "@/features/campaign/components/quest-type-badge";
import { normalizeCampaignAddons } from "@/features/campaign/create/addons-rules";

interface QuestCardProps {
  quest: Quest | QuestDetails;
  user: unknown;
  isUserEligible: (quest: Quest | QuestDetails) => boolean;
  getEligibilityReason: (quest: Quest | QuestDetails) => string | null;
  openTaskModal: (quest: Quest | QuestDetails) => void;
  hasUnderReviewTask: (quest: Quest | QuestDetails) => boolean;
  handleVerifyQuest: (quest: Quest | QuestDetails) => void;
  verifyingQuestId: string | null;
  login: () => void;
  isProcessing: boolean;
  isFullWidth?: boolean;
  onShareLink?: () => void;
}

// Utility functions (extracted from QuestsGrid.tsx)
const hasQuestStarted = (startDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date();
  const start = new Date(startDate);
  const nowUTC = now.getTime() + offset * 60 * 1000;
  const startUTC = start.getTime();
  return nowUTC >= startUTC;
};

const getOrdinalSuffix = (day: number): string => {
  if (day > 3 && day < 21) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
};

const formatDateWithOrdinal = (date: Date): string => {
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "short" });
  return `${day}${getOrdinalSuffix(day)} ${month}`;
};

const formatTime24Hour = (date: Date): string => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}`;
};

const generateAvatar = (
  handle?: string,
  width: number = 8,
  height: number = 8
) => {
  return (
    <div
      className={`rounded-full bg-gradient-to-br from-secondary-text to-red flex items-center justify-center text-dark-primary text-sm font-semibold`}
      style={{ width: `${width * 4}px`, height: `${height * 4}px` }}
    >
      {handle?.charAt(0)?.toUpperCase() || "?"}
    </div>
  );
};

export const QuestCard = ({
  quest,
  verifyingQuestId,
  isFullWidth = false,
  onShareLink,
}: QuestCardProps) => {
  const isMobile = useIsMobile();
  const gradientBg = useGradientFromImage(
    quest.tasks?.[0]?.profile_image_url
  );
  const [isParticipationRulesOpen, setIsParticipationRulesOpen] =
    useState(false);

  const primaryTask =
    quest.tasks && quest.tasks.length > 0 ? quest.tasks[0] : null;
  const hasDmServiceAddon =
    quest.has_dm_service_addon ??
    normalizeCampaignAddons(quest.addons).dm_service;

  const isAllowed = true;

  return (
    <div
      key={quest.id}
      className={`p-4 transition-all duration-200 relative overflow-hidden border border-card-border rounded-[20px] bg-secondary-bg dark:[background:var(--quest-gradient)] ${
        isFullWidth ? "w-full" : ""
      }
               ${
                 quest.start_date && !hasQuestStarted(quest.start_date)
                   ? "opacity-70 cursor-not-allowed"
                   : verifyingQuestId === quest.id
                   ? "opacity-70 cursor-wait"
                   : isAllowed
                   ? "opacity-100 cursor-pointer"
                   : "opacity-100 cursor-pointer"
               }`}
      style={
        {
          "--quest-gradient": gradientBg,
        } as React.CSSProperties
      }
      // style={{
      //   background: profileColors[quest.id]
      //     ? (() => {
      //         // Create a lighter, more vibrant version of the dominant color
      //         const hex = profileColors[quest.id];
      //         const rgb = parseInt(hex.slice(1), 16);
      //         const r = (rgb >> 16) & 255;
      //         const g = (rgb >> 8) & 255;
      //         const b = rgb & 255;

      //         // Calculate brightness and create lighter variant for darker colors
      //         const brightness = (r + g + b) / 3;
      //         const isDarkColor = brightness < 100;

      //         if (isDarkColor) {
      //           // For dark colors, create a lighter, more vibrant version
      //           const lightenFactor = 1.8;
      //           const lightR = Math.min(
      //             255,
      //             Math.round(r * lightenFactor)
      //           );
      //           const lightG = Math.min(
      //             255,
      //             Math.round(g * lightenFactor)
      //           );
      //           const lightB = Math.min(
      //             255,
      //             Math.round(b * lightenFactor)
      //           );
      //           const lightHex = `#${lightR
      //             .toString(16)
      //             .padStart(2, "0")}${lightG
      //             .toString(16)
      //             .padStart(2, "0")}${lightB
      //             .toString(16)
      //             .padStart(2, "0")}`;

      //           return `radial-gradient(ellipse at center top, ${lightHex}70 0%, ${lightHex}50 25%, ${lightHex}30 40%, ${hex}20 70%, transparent 85%)`;
      //         } else {
      //           // For bright colors, use original color
      //           return `radial-gradient(ellipse at center top, ${hex}30 0%, ${hex}20 25%, ${hex}15 50%, transparent 80%)`;
      //         }
      //       })()
      //     : "transparent",
      // }}
    >
      {/* Top Section - Reward Amount and Action Button */}
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="border border-neutral-border rounded-full px-1.5 py-0.5 flex items-center gap-2">
            <span className="text-primary-text text-sm font-bold flex items-center gap-1">
              <img
                src={usdChainIcon(quest.chain || "")}
                alt={quest.chain}
                className="w-4.5 h-4.5 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
              {quest.reward_pool % 1 === 0
                ? quest.reward_pool.toFixed(0)
                : quest.reward_pool.toFixed(1)}{" "}
              USDC
            </span>
          </div>
          <QuestTypeBadge quest={quest} />
          {hasDmServiceAddon && (
            <div
              className="nded-full flex items-center"
              title="DM service add-on enabled"
            >
              <MessageSquareIcon className="w-4 h-4 text-red" />
              {/* <span className="text-primary-text text-xs font-medium">DM</span> */}
            </div>
          )}
          {quest.chain && (
            <img
              src={chainIcon(quest.chain)}
              alt={quest.chain}
              className="w-4 h-4 object-contain rounded-full"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onShareLink && (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                onShareLink();
              }}
              variant="secondary"
              size="icon"
              className="rounded-full"
              aria-label="Share"
            >
              <Link2 className="h-4 w-4" />
            </Button>
          )}
          <Button
            onClick={(e) => {
              e.stopPropagation();
              setIsParticipationRulesOpen(true);
            }}
            variant="secondary"
            size="xs"
            // className="text-secondary-text border-primary-border hover:bg-tertiary-bg hover:text-primary-text"
          >
            <span className="sm:hidden">Rules</span>
            <span className="hidden sm:inline">Participation Rules</span>
          </Button>
        </div>
      </div>

      {/* Campaign Title */}
      <div className="h-14 mb-2 flex items-start gap-3">
        {/* <div className="relative">
                  {primaryTask && primaryTask.profile_image_url ? (
                    <img
                      src={primaryTask.profile_image_url}
                      alt={quest.title}
                      className="w-8 h-8 rounded-xl object-cover"
                    />
                  ) : (
                    generateAvatar(quest.creator_x_handle)
                  )}
                </div> */}
        <div className="flex-1">
          <h3 className="text-primary-text text-2xl sm:text-3xl font-semibold line-clamp-2 mb-2">
            {truncateText(quest.title, isMobile ? 25 : 35)}
          </h3>
        </div>
      </div>

      {/* Stats Section */}
      <div className="space-y-2 relative">
        {/* Participants and Time */}
        <div className="flex items-start gap-4 flex-row justify-start">
          <div className="flex flex-row gap-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-secondary-text" />
              <span className="text-secondary-text text-sm">
                {quest.total_claimed || 0}/{quest.total_users_to_reward} Winners
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-secondary-text" />
              <span className="text-secondary-text text-sm">
                {quest.total_participants || 0} Participants
              </span>
            </div>
            {!isMobile && quest.start_date && quest.end_date && (
              <div className=" flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-secondary-text" />
                <span className="text-secondary-text">
                  <span className=" text-secondary-text">
                    {formatTime24Hour(new Date(quest.start_date))}
                  </span>{" "}
                  <span className="text-tertiary-text">
                    {formatDateWithOrdinal(new Date(quest.start_date))}
                  </span>{" "}
                  <span className=" text-secondary-text">-</span>{" "}
                  <span className=" text-secondary-text">
                    {formatTime24Hour(new Date(quest.end_date))}
                  </span>{" "}
                  <span className="text-tertiary-text">
                    {formatDateWithOrdinal(new Date(quest.end_date))}
                  </span>
                </span>
              </div>
            )}
          </div>
          {/* <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-400 text-sm">{timeInfo}</span>
                    </div> */}
        </div>
        {isMobile && quest.start_date && quest.end_date && (
          <div className=" flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-secondary-text" />
            <span className="text-secondary-text">
              <span className=" text-secondary-text">
                {formatTime24Hour(new Date(quest.start_date))}
              </span>{" "}
              <span className="text-tertiary-text">
                {formatDateWithOrdinal(new Date(quest.start_date))}
              </span>{" "}
              <span className=" text-secondary-text">-</span>{" "}
              <span className=" text-secondary-text">
                {formatTime24Hour(new Date(quest.end_date))}
              </span>{" "}
              <span className="text-tertiary-text">
                {formatDateWithOrdinal(new Date(quest.end_date))}
              </span>
            </span>
          </div>
        )}

        {/* Profile Image in Bottom Right */}
        <div className="absolute -bottom-8 -right-8">
          {primaryTask && primaryTask.profile_image_url ? (
            <img
              src={primaryTask.profile_image_url}
              alt={quest.title}
              className="w-24 h-24 rounded-full object-cover opacity-50"
            />
          ) : (
            <div className="opacity-50">
              {generateAvatar(quest.creator_x_handle, 24, 24)}
            </div>
          )}
        </div>
      </div>

      {/* Participation Rules Modal */}
      <Dialog
        open={isParticipationRulesOpen}
        onOpenChange={setIsParticipationRulesOpen}
      >
        <DialogContent className="bg-primary-card border-card-border max-w-md">
          <DialogHeader>
            <DialogTitle className="text-primary-text">
              Participation Rules
            </DialogTitle>
          </DialogHeader>
          <DialogDescription className="text-secondary-text pt-2">
            In case you delete the post or unfollow the account or remove your
            quote/reply/retweet, we will penalise your account and your account
            will become ineligible for upcoming campaigns for a period between 1
            month to 3 months.
            <br />
            <br />
            Repeated offenders will be permanently banned.
          </DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  );
};
