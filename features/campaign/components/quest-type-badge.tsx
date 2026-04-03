import { Quest } from "@/lib/types";

interface QuestTypeBadgeProps {
  quest: Pick<Quest, "is_raffle" | "reward_system">;
  className?: string;
}

export function QuestTypeBadge({ quest, className = "" }: QuestTypeBadgeProps) {
  const getQuestTypeIcon = () => {
    if (quest.is_raffle) {
      return "/raffleIcon.png";
    }
    if (quest.reward_system === "custom") {
      return "/targetedIcon.png";
    }
    return "/fcfsIcon.png";
  };

  const getQuestTypeText = () => {
    if (quest.is_raffle) {
      return "Raffle";
    }
    if (quest.reward_system === "custom") {
      return "Targeted";
    }
    return "FCFS";
  };

  return (
    <div
      className={`rounded-full px-1.5 py-1 border border-neutral-border flex items-center gap-2 ${className}`}
    >
      <img
        src={getQuestTypeIcon()}
        alt={getQuestTypeText()}
        className="w-4 h-4 object-contain"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
      <span className="text-sm font-bold text-primary-text ">
        {getQuestTypeText()}
      </span>
    </div>
  );
}

//for text

// import { Network } from "@/components/icons";
// import { Quest } from "@/lib/types";

// interface QuestTypeBadgeProps {
//   quest: Pick<Quest, "is_raffle" | "reward_system">;
//   className?: string;
// }

// export function QuestTypeBadge({ quest, className = "" }: QuestTypeBadgeProps) {
//   const getQuestType = () => {
//     if (quest.is_raffle) {
//       return "Raffle";
//     }
//     if (quest.reward_system === "custom") {
//       return "Targeted";
//     }
//     return "FCFS";
//   };

//   return (
//     <div
//       className={`rounded-full px-1.5 py-1 flex items-center gap-2 border border-red ${className}`}
//     >
//       <Network className="w-3 h-3 text-red" />
//       <span className="text-red text-sm font-bold">{getQuestType()}</span>
//     </div>
//   );
// }
