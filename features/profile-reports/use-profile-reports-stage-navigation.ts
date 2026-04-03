"use client";

import { useEffect, useRef, useState } from "react";
import type {
  FounderJourneyStage,
  FounderJourneyStageId,
} from "@/features/profile-reports/types";

type ScrollContainer = Window | HTMLElement;

function isWindowScrollContainer(container: ScrollContainer): container is Window {
  return "scrollY" in container;
}

function toggleStageId(
  currentExpandedStageIds: FounderJourneyStageId[],
  stageId: FounderJourneyStageId
) {
  return currentExpandedStageIds.includes(stageId)
    ? currentExpandedStageIds.filter((expandedStageId) => expandedStageId !== stageId)
    : [...currentExpandedStageIds, stageId];
}

export function useProfileReportsStageNavigation(
  stages: FounderJourneyStage[],
  suggestedStageId: FounderJourneyStageId
) {
  const [activeStageId, setActiveStageId] =
    useState<FounderJourneyStageId>(suggestedStageId);
  const [stageWasOverridden, setStageWasOverridden] = useState(false);
  const [expandedStageIds, setExpandedStageIds] = useState<FounderJourneyStageId[]>(
    () => stages.map((stage) => stage.id)
  );
  const stageNavRef = useRef<HTMLDivElement | null>(null);
  const stageSectionRefs = useRef<
    Partial<Record<FounderJourneyStageId, HTMLElement | null>>
  >({});
  const scrollContainerRef = useRef<ScrollContainer | null>(null);

  useEffect(() => {
    setExpandedStageIds((currentExpandedStageIds) => {
      const nextStageIds = stages.map((stage) => stage.id);
      const preservedStageIds = currentExpandedStageIds.filter((stageId) =>
        nextStageIds.includes(stageId)
      );

      return [
        ...preservedStageIds,
        ...nextStageIds.filter((stageId) => !preservedStageIds.includes(stageId)),
      ];
    });
  }, [stages]);

  useEffect(() => {
    if (!stageWasOverridden) {
      setActiveStageId(suggestedStageId);
    }
  }, [stageWasOverridden, suggestedStageId]);

  useEffect(() => {
    let frameId = 0;

    const getScrollContainer = (): ScrollContainer => {
      if (scrollContainerRef.current) return scrollContainerRef.current;

      const scrollContainer = stageNavRef.current?.closest("main");
      scrollContainerRef.current = scrollContainer ?? window;
      return scrollContainerRef.current;
    };

    const getStageAnchorOffset = () => {
      const rootStyles = window.getComputedStyle(document.documentElement);
      const stickyTop =
        Number.parseFloat(rootStyles.getPropertyValue("--app-sticky-top")) || 0;
      const railHeight = stageNavRef.current?.getBoundingClientRect().height ?? 0;

      return stickyTop + railHeight + 20;
    };

    const syncActiveStageFromScroll = () => {
      frameId = 0;

      const scrollContainer = getScrollContainer();
      const containerTop = isWindowScrollContainer(scrollContainer)
        ? 0
        : scrollContainer.getBoundingClientRect().top;
      const anchor = containerTop + getStageAnchorOffset();
      const sectionPositions = stages.flatMap((stage) => {
        const section = stageSectionRefs.current[stage.id];
        if (!section) return [];

        return [{ stageId: stage.id, top: section.getBoundingClientRect().top }];
      });

      if (sectionPositions.length === 0) return;

      const passedStage =
        [...sectionPositions].reverse().find(({ top }) => top <= anchor)?.stageId ?? null;
      const nextStageId =
        passedStage ??
        sectionPositions.reduce((closest, current) => {
          const currentDistance = Math.abs(current.top - anchor);
          const closestDistance = Math.abs(closest.top - anchor);
          return currentDistance < closestDistance ? current : closest;
        }).stageId;

      if (nextStageId) {
        setActiveStageId((currentStageId) =>
          currentStageId === nextStageId ? currentStageId : nextStageId
        );
      }
    };

    const queueSync = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(syncActiveStageFromScroll);
    };

    queueSync();
    const scrollContainer = getScrollContainer();
    if (isWindowScrollContainer(scrollContainer)) {
      window.addEventListener("scroll", queueSync, { passive: true });
    } else {
      scrollContainer.addEventListener("scroll", queueSync, { passive: true });
    }
    window.addEventListener("resize", queueSync);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      if (isWindowScrollContainer(scrollContainer)) {
        window.removeEventListener("scroll", queueSync);
      } else {
        scrollContainer.removeEventListener("scroll", queueSync);
      }
      window.removeEventListener("resize", queueSync);
    };
  }, [stages]);

  const getStageScrollOffset = () => {
    const rootStyles = window.getComputedStyle(document.documentElement);
    const stickyTop =
      Number.parseFloat(rootStyles.getPropertyValue("--app-sticky-top")) || 0;
    const railHeight = stageNavRef.current?.getBoundingClientRect().height ?? 0;

    return stickyTop + railHeight + 20;
  };

  const scrollToStage = (stageId: FounderJourneyStageId) => {
    const targetSection =
      stageSectionRefs.current[stageId] ?? document.getElementById(`stage-${stageId}`);

    if (!targetSection) return;

    const scrollContainer =
      scrollContainerRef.current ?? stageNavRef.current?.closest("main") ?? window;
    scrollContainerRef.current = scrollContainer;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const targetTop =
      (isWindowScrollContainer(scrollContainer)
        ? window.scrollY
        : scrollContainer.scrollTop) +
      targetSection.getBoundingClientRect().top -
      (isWindowScrollContainer(scrollContainer)
        ? 0
        : scrollContainer.getBoundingClientRect().top) -
      getStageScrollOffset();

    const scrollTarget = {
      top: Math.max(targetTop, 0),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    } as const;

    if (isWindowScrollContainer(scrollContainer)) {
      window.scrollTo(scrollTarget);
      return;
    }

    scrollContainer.scrollTo(scrollTarget);
  };

  const handleStageSelect = (stageId: FounderJourneyStageId) => {
    setStageWasOverridden(true);
    setActiveStageId(stageId);
    setExpandedStageIds((currentExpandedStageIds) =>
      currentExpandedStageIds.includes(stageId)
        ? currentExpandedStageIds
        : [...currentExpandedStageIds, stageId]
    );
    scrollToStage(stageId);
  };

  return {
    activeStageId,
    expandedStageIds,
    stageNavRef,
    stageSectionRefs,
    handleStageSelect,
    toggleStage: (stageId: FounderJourneyStageId) =>
      setExpandedStageIds((currentExpandedStageIds) =>
        toggleStageId(currentExpandedStageIds, stageId)
      ),
  };
}
