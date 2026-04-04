import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Main heading text */
  title: React.ReactNode;
  /** Optional class names for the title element */
  titleClassName?: string;
  /** Optional subtitle or description below the title */
  description?: React.ReactNode;
  /** Title size variant */
  size?: "sm" | "md" | "lg";
  /** Additional class names for the wrapper */
  className?: string;
  /** Optional CTA or action element */
  action?: React.ReactNode;
  /** Keep subtitle slot height even when description is missing */
  reserveDescriptionSpace?: boolean;
  /** Optional media (e.g. avatar) to the left of the title stack; keeps action on the right */
  leading?: React.ReactNode;
}

interface PageHeaderIconChipProps {
  iconSrc: string;
  className?: string;
  iconClassName?: string;
}

const titleSizeClasses = {
  sm: "text-2xl leading-8",
  md: "text-2xl leading-8",
  lg: "text-2xl leading-8",
};

export function PageHeaderIconChip({
  iconSrc,
  className,
  iconClassName,
}: PageHeaderIconChipProps) {
  return (
    <span
      data-page-header-icon-chip="true"
      data-icon-src={iconSrc}
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b65c2]/10 text-[#0b65c2]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-5 w-5 bg-current", iconClassName)}
        style={{
          maskImage: `url(${iconSrc})`,
          WebkitMaskImage: `url(${iconSrc})`,
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskSize: "20px 20px",
          WebkitMaskSize: "20px 20px",
        }}
      />
    </span>
  );
}

export function PageHeader({
  title,
  titleClassName,
  description,
  size = "sm",
  className,
  action,
  reserveDescriptionSpace = true,
  leading,
}: PageHeaderProps) {
  const hasDescription =
    typeof description === "string"
      ? description.trim().length > 0
      : Boolean(description);

  const titleStack = (
    <div className="flex min-w-0 flex-col gap-1">
      <h1
        className={cn(
          "page-header-title font-medium",
          titleSizeClasses[size],
          titleClassName
        )}
      >
        {title}
      </h1>
      {(hasDescription || reserveDescriptionSpace) && (
        <p
          className={cn(
            "page-header-subtitle !mt-0",
            !hasDescription && "invisible",
          )}
          aria-hidden={!hasDescription}
        >
          {hasDescription ? description : "\u00A0"}
        </p>
      )}
    </div>
  );

  return (
    <div className={cn("page-header mb-4", className)}>
      {leading ? (
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          {leading}
          <div className="min-w-0 flex-1">{titleStack}</div>
        </div>
      ) : (
        <div>{titleStack}</div>
      )}
      {action && <div className="shrink-0 self-start sm:self-center">{action}</div>}
    </div>
  );
}
