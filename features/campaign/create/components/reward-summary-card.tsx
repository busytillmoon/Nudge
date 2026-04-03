import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { InfoIcon } from "@/components/icons";

type RewardSummardCardProps = {
  className?: string;
  title: string;
  body: React.ReactNode;
  error?: React.ReactNode;
};

function RewardSummardCard({
  className,
  title,
  body,
  error,
}: RewardSummardCardProps) {
  const errorTooltip = error ? (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger type="button">
          <InfoIcon className="w-3.5 h-3.5" />
        </TooltipTrigger>

        <TooltipContent className="w-72">
          <p>{error}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ) : null;

  return (
    <div
      className={cn(
        "p-3 rounded-lg border bg-secondary-bg border-subtle-border",
        error ? "bg-red-bg border-red" : null,
        className
      )}
    >
      <p className="flex flex-1 text-xs text-tertiary-text mb-1">
        <span className="flex-1">{title}</span>

        {errorTooltip}
      </p>

      <p className="text-sm font-semibold capitalize text-primary-text">
        {body}
      </p>
    </div>
  );
}

export { RewardSummardCard, type RewardSummardCardProps };
