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
}: PageHeaderProps) {
  const hasDescription =
    typeof description === "string"
      ? description.trim().length > 0
      : Boolean(description);

  return (
    <div className={cn("page-header mb-4", className)}>
      <div>
        <h1
          className={cn(
            "page-header-title mb-1 font-medium",
            titleSizeClasses[size],
            titleClassName
          )}
        >
          {title}
        </h1>
        {(hasDescription || reserveDescriptionSpace) && (
          <p className={cn("page-header-subtitle", !hasDescription && "invisible")} aria-hidden={!hasDescription}>
            {hasDescription ? description : "\u00A0"}
          </p>
        )}
      </div>
      {action && <div className="shrink-0 self-start sm:self-center">{action}</div>}
    </div>
  );
}
