export function getDirectoryTableLayout(isMobile: boolean) {
  if (isMobile) {
    return {
      selectionAreaClassName: "flex flex-col",
      tableShellClassName: "",
      containerClassName:
        "directory-mobile-table-shell !h-auto !max-h-none !rounded-none !border-0 !bg-none !bg-transparent !shadow-none !backdrop-blur-none !overflow-x-hidden !overflow-y-visible !pb-0",
      headerBackgroundClassName: "",
      virtualize: false,
    } as const;
  }

  return {
    selectionAreaClassName: "flex h-full min-h-0 flex-col",
    tableShellClassName: "min-h-0 flex-1",
    containerClassName: "table-viewport-scroll h-full",
    headerBackgroundClassName: "",
    virtualize: true,
  } as const;
}
