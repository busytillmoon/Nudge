"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { AILogEntry } from "../../types";
import { ChevronDown } from "@/components/icons";
import { Button } from "@/components/ui/button";

interface AIAgentLogsProps {
  logs: AILogEntry[];
}

export function AIAgentLogs({ logs }: AIAgentLogsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const checkScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(!isNearBottom);
    };

    container.addEventListener("scroll", checkScroll);
    checkScroll();

    return () => container.removeEventListener("scroll", checkScroll);
  }, [logs]);

  const scrollToBottom = () => {
    containerRef.current?.scrollTo({
      top: containerRef.current.scrollHeight,
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-primary-text">AI Agent Logs</h3>
      <Card className="bg-secondary-bg border-neutral-border relative">
        <div
          ref={containerRef}
          className="h-[600px] overflow-y-auto p-4 space-y-3 custom-scrollbar"
        >
          {logs.map((log, index) => (
            <div
              key={index}
              className={`flex ${
                log.type === "system"
                  ? "justify-center"
                  : log.type === "user"
                  ? "justify-end"
                  : "justify-start"
              } animate-scale-in`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2 ${
                  log.type === "system"
                    ? "bg-tertiary-bg/50 text-tertiary-text italic text-xs text-center"
                    : log.type === "user"
                    ? "bg-blue-bg text-primary-text"
                    : "bg-secondary-bg border border-neutral-border text-primary-text"
                }`}
              >
                {log.type === "system" ? (
                  <div className="text-center">{log.message}</div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-tertiary-text">
                      <span>[{log.timestamp}]</span>
                      {log.user_handle && (
                        <span className="font-semibold text-secondary-text">
                          @{log.user_handle}
                        </span>
                      )}
                      {log.interaction_id && (
                        <span className="text-tertiary-text">
                          - interaction #{log.interaction_id}
                        </span>
                      )}
                    </div>
                    <div className="text-sm leading-relaxed">{log.message}</div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Scroll to bottom button */}
        {showScrollButton && (
          <div className="absolute bottom-4 right-4">
            <Button
              variant="outline"
              size="icon"
              onClick={scrollToBottom}
              className="rounded-full animate-bounce-in"
            >
              <ChevronDown className="w-4 h-4" />
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

