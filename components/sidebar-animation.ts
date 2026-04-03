import type { SidebarOpenMode, SidebarTriggerRect } from "@/lib/sidebar-state";

export const SIDEBAR_CANVAS_INSET = 16;
export const SIDEBAR_DESKTOP_EXPANDED_WIDTH = 240;
export const SIDEBAR_DESKTOP_HEIGHT_OFFSET = 36;
export const SIDEBAR_DESKTOP_COLLAPSED_DOCK_WIDTH = 40;

type SidebarViewport = {
  width: number;
  height: number;
};

function getSidebarHeight(viewport: SidebarViewport) {
  return Math.max(viewport.height - SIDEBAR_DESKTOP_HEIGHT_OFFSET, 0);
}

export function getExpandedSidebarRect(
  mode: SidebarOpenMode,
  viewport: SidebarViewport
): SidebarTriggerRect {
  if (mode === "mobile") {
    return {
      top: 0,
      left: 0,
      width: Math.max(viewport.width, 0),
      height: Math.max(viewport.height, 0),
    };
  }

  return {
    top: SIDEBAR_CANVAS_INSET,
    left: SIDEBAR_CANVAS_INSET,
    width: SIDEBAR_DESKTOP_EXPANDED_WIDTH,
    height: getSidebarHeight(viewport),
  };
}

export function getDesktopCollapsedDockRect(
  viewport: SidebarViewport
): SidebarTriggerRect {
  return {
    top: SIDEBAR_CANVAS_INSET,
    left: SIDEBAR_CANVAS_INSET,
    width: SIDEBAR_DESKTOP_COLLAPSED_DOCK_WIDTH,
    height: getSidebarHeight(viewport),
  };
}

export function getOpeningAnimationRects(
  mode: SidebarOpenMode,
  triggerRect: SidebarTriggerRect,
  viewport: SidebarViewport
): {
  fromRect: SidebarTriggerRect;
  toRect: SidebarTriggerRect;
} {
  const expandedRect = getExpandedSidebarRect(mode, viewport);

  if (mode === "desktop") {
    return {
      fromRect: getDesktopCollapsedDockRect(viewport),
      toRect: expandedRect,
    };
  }

  return {
    fromRect: triggerRect,
    toRect: expandedRect,
  };
}

export function getClosingAnimationRects(
  mode: SidebarOpenMode,
  currentRect: SidebarTriggerRect,
  triggerRect: SidebarTriggerRect,
  viewport: SidebarViewport
): {
  fromRect: SidebarTriggerRect;
  toRect: SidebarTriggerRect;
} {
  if (mode === "desktop") {
    return {
      fromRect: currentRect,
      toRect: getDesktopCollapsedDockRect(viewport),
    };
  }

  return {
    fromRect: currentRect,
    toRect: {
      ...triggerRect,
      left: SIDEBAR_CANVAS_INSET,
    },
  };
}
