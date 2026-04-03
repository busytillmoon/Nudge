import { cn } from "@/lib/utils";

function DotIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "block size-4 rounded-full bg-current",
        className
      )}
      {...props}
    />
  );
}

export default DotIcon;
