import {
  getClosingAnimationRects,
  getDesktopCollapsedDockRect,
  getExpandedSidebarRect,
  getOpeningAnimationRects,
} from "@/components/sidebar-animation";
import type { SidebarTriggerRect } from "@/lib/sidebar-state";

const VIEWPORT = {
  width: 1440,
  height: 900,
};

const DESKTOP_TRIGGER_RECT: SidebarTriggerRect = {
  top: 24,
  left: 308,
  width: 32,
  height: 32,
};

const CURRENT_DESKTOP_RECT: SidebarTriggerRect = {
  top: 16,
  left: 16,
  width: 240,
  height: 864,
};

describe("sidebar animation geometry", () => {
  it("[sidebar-desktop-animation-anchors-left-dock] keeps desktop sidebar open and close animations anchored to a fixed left dock instead of the clicked trigger", () => {
    const collapsedDockRect = getDesktopCollapsedDockRect(VIEWPORT);

    expect(getExpandedSidebarRect("desktop", VIEWPORT)).toEqual({
      top: 16,
      left: 16,
      width: 240,
      height: 864,
    });

    expect(collapsedDockRect).toEqual({
      top: 16,
      left: 16,
      width: 40,
      height: 864,
    });

    expect(
      getOpeningAnimationRects("desktop", DESKTOP_TRIGGER_RECT, VIEWPORT)
    ).toEqual({
      fromRect: collapsedDockRect,
      toRect: CURRENT_DESKTOP_RECT,
    });

    expect(
      getClosingAnimationRects(
        "desktop",
        CURRENT_DESKTOP_RECT,
        DESKTOP_TRIGGER_RECT,
        VIEWPORT
      )
    ).toEqual({
      fromRect: CURRENT_DESKTOP_RECT,
      toRect: collapsedDockRect,
    });
  });

  it("[sidebar-mobile-animation-full-bleed-left-collapse] uses a full-bleed mobile panel and collapses back toward the left dock", () => {
    const mobileTriggerRect: SidebarTriggerRect = {
      top: 12,
      left: 284,
      width: 44,
      height: 44,
    };

    const expandedMobileRect = getExpandedSidebarRect("mobile", VIEWPORT);

    expect(expandedMobileRect).toEqual({
      top: 0,
      left: 0,
      width: 1440,
      height: 900,
    });

    expect(
      getOpeningAnimationRects("mobile", mobileTriggerRect, VIEWPORT)
    ).toEqual({
      fromRect: mobileTriggerRect,
      toRect: expandedMobileRect,
    });

    expect(
      getClosingAnimationRects(
        "mobile",
        expandedMobileRect,
        mobileTriggerRect,
        VIEWPORT
      )
    ).toEqual({
      fromRect: expandedMobileRect,
      toRect: {
        ...mobileTriggerRect,
        left: 16,
      },
    });
  });
});
