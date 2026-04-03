import { cn } from "@/lib/utils"

function AppLoaderIcon({ className }: { className?: string }) {
  return (
    <div className={cn(
      "animate-spin rounded-full h-8 w-8 border-b-2 border-light-primary",
      className
    )} />
  )
}

export { AppLoaderIcon }
