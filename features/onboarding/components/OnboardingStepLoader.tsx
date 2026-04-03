type OnboardingStepLoaderProps = {
  className?: string;
  message?: string;
};

export function OnboardingStepLoader({
  className = "min-h-[calc(100vh-56px)]",
  message = "Getting things ready...",
}: OnboardingStepLoaderProps) {
  return (
    <div className={`flex items-center justify-center ${className} bg-primary-bg px-4`}>
      <div className="bg-primary-card border border-neutral-border rounded-3xl max-w-md w-full shadow-sm min-h-[520px] flex flex-col items-center justify-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-sm bg-secondary-text animate-pulse" />
          <div
            className="w-2.5 h-2.5 rounded-sm bg-secondary-text animate-pulse"
            style={{ animationDelay: "150ms" }}
          />
          <div
            className="w-2.5 h-2.5 rounded-sm bg-secondary-text animate-pulse"
            style={{ animationDelay: "300ms" }}
          />
        </div>
        <p className="text-sm text-tertiary-text">{message}</p>
      </div>
    </div>
  );
}
