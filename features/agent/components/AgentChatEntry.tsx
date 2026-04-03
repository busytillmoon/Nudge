"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bot, Search } from "@/components/icons";
import { shouldIgnoreShortcutTarget } from "./agent-chat-shortcuts";

export default function AgentChatEntry() {
  const router = useRouter();
  const pathname = usePathname();
  const isAgentsRoute = pathname?.startsWith("/agents");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreShortcutTarget(event.target)) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        router.push("/agents?newAgent=1");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  if (isAgentsRoute) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => router.push("/agents?newAgent=1")}
        className="topbar-icon-btn md:hidden"
        title="Ask AI"
        aria-label="Ask AI"
      >
        <Bot className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => router.push("/agents?newAgent=1")}
        className="topbar-control-surface topbar-search-trigger hidden md:inline-flex px-[10px] pl-[12px] pr-[10px]"
      >
        <Search className="h-4 w-4 shrink-0 text-current" />
        <span className="text-[14px] font-medium tracking-[-0.01em]">
          Ask AI
        </span>
        <kbd className="topbar-search-shortcut">⌘K</kbd>
      </button>
    </div>
  );
}
