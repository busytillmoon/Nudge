"use client";

import { useState, type FocusEvent } from "react";
import Link from "next/link";
import { ArrowUpRight } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FounderJourneyTopic } from "@/features/profile-reports/types";
import {
  getTopicStatusLabel,
  getTopicStatusVariant,
  type TopicState,
} from "@/features/profile-reports/view-model";
import { cn } from "@/lib/utils";

type ProfileReportsTopicCardProps = {
  topic: FounderJourneyTopic;
  topicState: TopicState;
};

function renderTopicLink(
  topic: FounderJourneyTopic,
  availability: TopicState["availability"]
) {
  if (!availability.isAvailable) {
    return (
      <span className="inline-flex min-h-10 min-w-[176px] items-center justify-center rounded-full border border-subtle-border bg-secondary-bg px-5 text-sm font-medium text-tertiary-text">
        {availability.label}
      </span>
    );
  }

  if (!topic.href) {
    return (
      <span className="inline-flex min-h-10 min-w-[176px] items-center justify-center rounded-full border border-subtle-border bg-secondary-bg px-5 text-sm font-medium text-tertiary-text">
        Not available
      </span>
    );
  }

  return (
    <Button
      asChild
      className="min-w-[176px] justify-center rounded-full px-5"
      variant={topic.status === "start-here" ? "primary" : "secondary"}
    >
      <Link href={topic.href}>
        See report
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </Button>
  );
}

function getPrimaryBadge(topic: FounderJourneyTopic, availability: TopicState["availability"]) {
  if (!availability.isAvailable) {
    return {
      label: availability.label,
      variant:
        availability.label === "Needs setup"
          ? ("yellow" as const)
          : ("subtle" as const),
    };
  }

  if (topic.status === "start-here") {
    return { label: "Start here", variant: "red" as const };
  }

  if (topic.status === "not-started") {
    return { label: "Next up", variant: "subtle" as const };
  }

  if (topic.status === "later") {
    return { label: "Later", variant: "subtle" as const };
  }

  return {
    label: getTopicStatusLabel(topic.status),
    variant: getTopicStatusVariant(topic.status),
  };
}

export function ProfileReportsTopicCard({
  topic,
  topicState,
}: ProfileReportsTopicCardProps) {
  const { availability, metric } = topicState;
  const [isDetailVisible, setIsDetailVisible] = useState(false);
  const isTopicMuted =
    !availability.isAvailable ||
    topic.status === "later" ||
    topic.status === "token-only";
  const primaryBadge = getPrimaryBadge(topic, availability);
  const usesQuantMetric = /\d|%|\+/.test(metric.value);
  const detailCopy = `${topic.whyItMatters} ${topic.goodLooksLike}`;
  const metricSignalClasses = cn(
    "mt-1.5 block w-[110px] whitespace-normal break-words text-[11px] font-semibold leading-4",
    metric.signalTone === "positive" && "text-green-text",
    metric.signalTone === "warning" && "text-yellow-text",
    metric.signalTone === "critical" && "text-red",
    metric.signalTone === "neutral" && "text-tertiary-text"
  );

  return (
    <article data-testid="guided-topic-card">
      <div
        className={cn(
          "group relative overflow-hidden rounded-[24px] border border-subtle-border shadow-[0_8px_24px_rgba(25,28,29,0.06)] transition-colors",
          isTopicMuted ? "bg-secondary-bg/85" : "bg-primary-card"
        )}
      >
        <div className="grid gap-4 px-5 pb-10 pt-5 lg:grid-cols-[136px_minmax(0,1fr)_200px] lg:items-start">
          <div className="flex min-h-[88px] flex-col justify-start">
            <span
              className={cn(
                usesQuantMetric
                  ? "text-2xl font-heading font-medium"
                  : "text-[1.75rem] font-heading font-medium leading-tight",
                isTopicMuted ? "text-secondary-text" : "text-primary-text"
              )}
            >
              {metric.value}
            </span>
            <span className="mt-2 block min-h-[2.4rem] w-[110px] whitespace-normal break-words text-[10px] font-bold uppercase leading-[1.2rem] tracking-[0.14em] text-tertiary-text">
              {metric.label}
            </span>
            <span className={metricSignalClasses}>{metric.signalLabel}</span>
          </div>

          <div className="flex min-h-[88px] min-w-0 flex-col">
            <div className="flex min-h-[32px] flex-wrap items-center gap-2">
              <h3 className="section-title">{topic.title}</h3>
              <Badge variant={primaryBadge.variant}>{primaryBadge.label}</Badge>
            </div>
            <div
              data-testid="guided-topic-detail-region"
              className="mt-2 max-w-[560px]"
              onPointerEnter={() => setIsDetailVisible(true)}
              onPointerLeave={() => setIsDetailVisible(false)}
              onFocusCapture={() => setIsDetailVisible(true)}
              onBlurCapture={(event: FocusEvent<HTMLDivElement>) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setIsDetailVisible(false);
                }
              }}
            >
              <p
                data-testid="guided-topic-detail-trigger"
                tabIndex={0}
                className="body-readable min-h-[2.75rem] text-sm leading-6 text-secondary-text outline-none transition-colors hover:text-primary-text focus-visible:text-primary-text"
              >
                {topic.description}
              </p>
              {isDetailVisible ? (
                <p
                  data-testid="guided-topic-detail"
                  className="body-readable mt-1 text-sm leading-6 text-primary-text"
                >
                  {detailCopy}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex min-h-[88px] flex-col items-stretch justify-start gap-3 lg:items-end">
            {renderTopicLink(topic, availability)}
          </div>
        </div>
      </div>
    </article>
  );
}
