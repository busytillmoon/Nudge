"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import Link from "next/link";

function BackButton({ children }: { children?: React.ReactNode }) {
  const isMobile = useIsMobile();

  return (
    <Link
      href=".."
      className={`inline-flex items-center text-primary-text hover:text-primary-text/80 transition-colors ${isMobile ? "text-xs" : "text-sm"
        }`}
    >
      <svg
        className={`${isMobile ? "w-3 h-3 mr-1" : "w-4 h-4 mr-2"}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 19l-7-7 7-7"
        />
      </svg>

      {children != null ? children
        : isMobile ? "Back"
          : "Go Back"}
    </Link>
  )
}

export { BackButton }
