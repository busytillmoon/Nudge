import { cn } from "@/lib/utils";
import { forwardRef, type HTMLAttributes } from "react";

type DivProps = HTMLAttributes<HTMLDivElement>;

export const PageViewport = forwardRef<HTMLDivElement, DivProps>(function PageViewport(
  { className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn(
        "flex h-app-page min-h-0 flex-col gap-[var(--app-page-gap)]",
        className
      )}
      {...props}
    />
  );
});

export function PageShell({ className, ...props }: DivProps) {
  return (
    <div
      className={cn("flex min-h-0 flex-1 flex-col gap-[var(--app-page-gap)]", className)}
      {...props}
    />
  );
}

export const PageSection = forwardRef<HTMLDivElement, DivProps>(function PageSection(
  { className, ...props },
  ref
) {
  return <div ref={ref} className={cn("shrink-0", className)} {...props} />;
});

export function PageBody({ className, ...props }: DivProps) {
  return (
    <div
      className={cn("flex min-h-0 flex-1 flex-col", className)}
      {...props}
    />
  );
}

export function PageScrollArea({ className, ...props }: DivProps) {
  return (
    <div
      className={cn("min-h-0 flex-1 overflow-y-auto", className)}
      {...props}
    />
  );
}

export const PageTableArea = forwardRef<HTMLDivElement, DivProps>(function PageTableArea(
  { className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn("min-h-0 flex-1 overflow-hidden", className)}
      {...props}
    />
  );
});
