export type HeaderThemeMode = "light" | "dark";

export function resolveHeaderTheme(
  theme: string | undefined,
  resolvedTheme: string | undefined,
): HeaderThemeMode {
  if (resolvedTheme === "dark" || theme === "dark") {
    return "dark";
  }

  return "light";
}

export function getHeaderThemeToggleConfig(activeTheme: HeaderThemeMode) {
  const nextTheme = activeTheme === "dark" ? "light" : "dark";

  return {
    isDarkTheme: activeTheme === "dark",
    nextTheme,
    label: `Switch to ${nextTheme} mode`,
  };
}
