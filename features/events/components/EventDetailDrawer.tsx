"use client";

import {
  CalendarIcon,
  ExternalLink,
  MapPin,
  Sparkles,
  UsersIcon,
} from "@/components/icons";
import { getMegaEventDisplayName } from "@/features/audiences/audienceFilterConfig";
import { getCountryFlagEmojiForLocation } from "../countryFlag";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { EventListItem } from "../types";

function formatDateLabel(value?: string) {
  if (!value) return "Date TBA";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function formatTimeLabel(value?: string) {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function scoreTone(score?: number) {
  if (typeof score !== "number")
    return "bg-secondary-bg text-tertiary-text";
  if (score >= 80) return "bg-[#EAF8EF] text-[#17803d]";
  if (score >= 60) return "bg-[#EEF5FF] text-[#0b65c2]";
  return "bg-[var(--red-bg)] text-[var(--red)]";
}

function BreakdownSection({
  label,
  percentage,
  count,
  color,
}: {
  label: string;
  percentage?: number;
  count?: number;
  color: string;
}) {
  if (percentage == null && count == null) return null;
  const pct = percentage ?? 0;
  return (
    <div className="flex items-center justify-between rounded-lg bg-secondary-bg/50 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <div className={cn("h-2.5 w-2.5 rounded-full", color)} />
        <span className="text-sm text-secondary-text">{label}</span>
      </div>
      <div className="flex items-center gap-3">
        {typeof count === "number" && (
          <span className="text-sm text-secondary-text">
            {count.toLocaleString()} people
          </span>
        )}
        <span className="min-w-[44px] text-right text-sm font-semibold text-primary-text">
          {percentage != null
            ? `${pct.toFixed(pct >= 10 ? 0 : 1)}%`
            : "--"}
        </span>
      </div>
    </div>
  );
}

export default function EventDetailDrawer({
  event,
  open,
  onOpenChange,
  megaEvents,
}: {
  event: EventListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  megaEvents?: Array<{ mega_event: string; mega_event_calender_api_id: string }> | null;
}) {
  if (!event) return null;

  const dateLabel = formatDateLabel(
    event.startDateTime ?? event.eventDate
  );
  const startTime = formatTimeLabel(event.startDateTime);
  const endTime = formatTimeLabel(event.endDateTime);
  const timeLabel = startTime
    ? `${startTime}${endTime ? ` – ${endTime}` : ""}`
    : event.timezone ?? undefined;

  const location =
    [event.city, event.country].filter(Boolean).join(", ") ||
    "Location TBA";

  const hasBreakdown =
    event.vcPercentage != null ||
    event.projectPercentage != null ||
    event.kolPercentage != null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col overflow-y-auto sm:max-w-lg"
      >
        <SheetHeader className="space-y-3">
          <div className="flex items-start justify-between gap-3 pr-6">
            <SheetTitle className="text-lg font-semibold leading-tight text-primary-text">
              {event.eventName}
            </SheetTitle>
            <span
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold",
                scoreTone(event.eventScore)
              )}
            >
              <Sparkles className="mr-1 h-3 w-3" />
              {typeof event.eventScore === "number"
                ? event.eventScore.toFixed(
                    event.eventScore >= 10 ? 0 : 1
                  )
                : "--"}
            </span>
          </div>

          {event.megaEventName && (
            <span className="inline-flex w-fit items-center rounded-full bg-secondary-bg px-2.5 py-0.5 text-xs font-medium text-secondary-text">
              {getMegaEventDisplayName(event.megaEventId ?? event.megaEventName, megaEvents)}
            </span>
          )}

          <SheetDescription className="sr-only">
            Event details for {event.eventName}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 flex-1 space-y-6">
          {/* Meta info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-secondary-text">
              {getCountryFlagEmojiForLocation(event.country, event.city) ? (
                <span className="text-lg leading-none" aria-hidden>
                  {getCountryFlagEmojiForLocation(event.country, event.city)}
                </span>
              ) : (
                <MapPin className="h-4 w-4 shrink-0 text-tertiary-text" />
              )}
              <span>{location}</span>
              {event.timezone && (
                <span className="text-tertiary-text">
                  · {event.timezone}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm text-secondary-text">
              <CalendarIcon className="h-4 w-4 shrink-0 text-tertiary-text" />
              <span>
                {dateLabel}
                {timeLabel && (
                  <span className="text-tertiary-text">
                    {" "}
                    · {timeLabel}
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Guests summary */}
          <div className="rounded-xl border border-[var(--table-chip-border)] p-4">
            <div className="flex items-center gap-2">
              <UsersIcon className="h-4 w-4 text-tertiary-text" />
              <span className="text-sm font-medium text-secondary-text">
                Guests
              </span>
            </div>
            <div className="mt-2 text-3xl font-bold text-primary-text">
              {typeof event.guestsCount === "number"
                ? event.guestsCount.toLocaleString()
                : "--"}
            </div>
          </div>

          {/* Breakdown */}
          {hasBreakdown && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-primary-text">
                Audience breakdown
              </h4>
              <div className="space-y-1.5">
                <BreakdownSection
                  label="VC attendees"
                  percentage={event.vcPercentage}
                  count={event.vcCount}
                  color="bg-[#0b65c2]"
                />
                <BreakdownSection
                  label="Project attendees"
                  percentage={event.projectPercentage}
                  count={event.projectCount}
                  color="bg-[#17803d]"
                />
                <BreakdownSection
                  label="KOL attendees"
                  percentage={event.kolPercentage}
                  count={event.kolCount}
                  color="bg-[var(--red)]"
                />
              </div>
            </div>
          )}

          {/* Event link */}
          {event.eventUrl && (
            <a
              href={event.eventUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--table-chip-border)] text-sm font-medium text-secondary-text transition-colors hover:bg-secondary-bg hover:text-primary-text"
            >
              <ExternalLink className="h-4 w-4" />
              Open event page
            </a>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
