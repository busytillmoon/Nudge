import type { LucideIcon } from "@/components/icons";

interface ComingSoonStateProps {
  icon: LucideIcon;
  description: string;
}

export function ComingSoonState({ icon: Icon, description }: ComingSoonStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 rounded-full bg-subtle-bg p-4">
        <Icon className="h-8 w-8 text-tertiary-text" />
      </div>
      <h3 className="mb-2 text-lg font-heading font-semibold text-primary-text">Coming Soon</h3>
      <p className="max-w-sm text-sm text-secondary-text">{description}</p>
    </div>
  );
}

