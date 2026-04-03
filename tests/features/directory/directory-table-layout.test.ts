import { describe, expect, it } from "vitest";
import { getDirectoryTableLayout } from "@/features/directory/components/directory-table-layout";

describe("directory table layout", () => {
  it("[directory-table-mobile-single-scroll] disables the table viewport scroll on mobile so the page owns the vertical scroll, the list drops the outer card shell, and the stacked list no longer renders its own sticky subheader", () => {
    expect(getDirectoryTableLayout(true)).toEqual({
      selectionAreaClassName: "flex flex-col",
      tableShellClassName: "",
      containerClassName:
        "directory-mobile-table-shell !h-auto !max-h-none !rounded-none !border-0 !bg-none !bg-transparent !shadow-none !backdrop-blur-none !overflow-x-hidden !overflow-y-visible !pb-0",
      headerBackgroundClassName: "",
      virtualize: false,
    });
  });

  it("[directory-table-desktop-keeps-virtualized-scroll] preserves the virtualized scroll container on desktop", () => {
    expect(getDirectoryTableLayout(false)).toEqual({
      selectionAreaClassName: "flex h-full min-h-0 flex-col",
      tableShellClassName: "min-h-0 flex-1",
      containerClassName: "table-viewport-scroll h-full",
      headerBackgroundClassName: "",
      virtualize: true,
    });
  });
});
