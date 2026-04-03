"use client";

export const SIDEBAR_COLLAPSE_STORAGE_KEY = "dopamyn.sidebar.collapsed";
export const SIDEBAR_PRODUCT_STORAGE_KEY = "dopamyn.sidebar.product";
export const SIDEBAR_COLLAPSE_CHANGE_EVENT = "dopamyn:sidebar-collapse-change";
export const SIDEBAR_OPEN_FROM_TRIGGER_EVENT = "dopamyn:sidebar-open-from-trigger";

type SidebarCollapseChangeDetail = {
  collapsed: boolean;
};

export type SidebarOpenMode = "desktop" | "mobile";

export type SidebarTriggerRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export function getElementRect(element: Element): SidebarTriggerRect {
  const rect = element.getBoundingClientRect();

  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

type SidebarOpenFromTriggerDetail = {
  mode: SidebarOpenMode;
  rect: SidebarTriggerRect;
};

export function readSidebarCollapsed(defaultValue = false): boolean {
  if (typeof window === "undefined") {
    return defaultValue;
  }

  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY) === "true";
  } catch {
    return defaultValue;
  }
}

export function syncSidebarCollapsed(collapsed: boolean) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, String(collapsed));
  } catch {
    // no-op
  }

  window.dispatchEvent(
    new CustomEvent<SidebarCollapseChangeDetail>(SIDEBAR_COLLAPSE_CHANGE_EVENT, {
      detail: { collapsed },
    })
  );
}

export function dispatchSidebarOpenFromTrigger(
  mode: SidebarOpenMode,
  element: HTMLElement
) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<SidebarOpenFromTriggerDetail>(SIDEBAR_OPEN_FROM_TRIGGER_EVENT, {
      detail: {
        mode,
        rect: getElementRect(element),
      },
    })
  );
}
