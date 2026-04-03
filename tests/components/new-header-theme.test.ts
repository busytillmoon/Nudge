import {
  getHeaderThemeToggleConfig,
  resolveHeaderTheme,
} from "@/components/new-header-theme";

describe("new-header theme toggle config", () => {
  it("[new-header-theme-toggle-respects-resolved-theme] derives the next mode label from the active resolved theme, including system-backed dark mode", () => {
    expect(
      getHeaderThemeToggleConfig(resolveHeaderTheme("light", "light")),
    ).toEqual({
      isDarkTheme: false,
      nextTheme: "dark",
      label: "Switch to dark mode",
    });

    expect(
      getHeaderThemeToggleConfig(resolveHeaderTheme("dark", "dark")),
    ).toEqual({
      isDarkTheme: true,
      nextTheme: "light",
      label: "Switch to light mode",
    });

    expect(
      getHeaderThemeToggleConfig(resolveHeaderTheme("system", "dark")),
    ).toEqual({
      isDarkTheme: true,
      nextTheme: "light",
      label: "Switch to light mode",
    });
  });
});
