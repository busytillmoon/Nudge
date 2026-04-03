"use client";

import type { ReactNode } from "react";
import { ArrowUp } from "@/components/icons";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type AgentMobileComposerProps = {
  input: string;
  onInputChange: (value: string) => void;
  onSubmit: (e?: { preventDefault?: () => void }) => void;
  disabled: boolean;
  canSubmit: boolean;
  placeholder: string;
  footer?: ReactNode;
  className?: string;
};

export function AgentMobileComposer({
  input,
  onInputChange,
  onSubmit,
  disabled,
  canSubmit,
  placeholder,
  footer,
  className,
}: AgentMobileComposerProps) {
  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "agent-composer-surface pointer-events-auto w-full rounded-[32px] px-[18px] py-[14px]",
        className
      )}
    >
      <div className="flex items-end gap-3">
        <Textarea
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSubmit();
            }
          }}
          disabled={disabled}
          placeholder={placeholder}
          rows={1}
          className="!min-h-[30px] max-h-[160px] !border-0 !bg-transparent !px-0 !py-2 text-[14px] leading-[1.6] text-primary-text !shadow-none !ring-0 resize-none placeholder:text-secondary-text disabled:cursor-wait disabled:opacity-80 focus-visible:!ring-0 focus-visible:!ring-offset-0"
        />

        <button
          type="submit"
          aria-label="Send message"
          disabled={!canSubmit}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-border bg-primary-text text-inverse-text transition-all disabled:bg-tertiary-bg disabled:text-tertiary-text"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>

      {footer ? <div className="pt-2">{footer}</div> : null}
    </form>
  );
}
