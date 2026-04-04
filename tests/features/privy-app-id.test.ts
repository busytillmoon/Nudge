import { describe, expect, it } from "vitest";
import {
  PRIVY_APP_ID_DEV_PLACEHOLDER,
  resolvePrivyAppId,
  isPrivyAppIdWellFormed,
} from "@/lib/constants";

describe("resolvePrivyAppId", () => {
  it("[privy-app-id-resolve-trims-25] returns trimmed value when length is 25", () => {
    const id = `cl${"x".repeat(23)}`;
    expect(id.length).toBe(25);
    expect(resolvePrivyAppId(`  ${id}  `, "development")).toBe(id);
  });

  it("[privy-app-id-resolve-dev-placeholder] uses dev placeholder when env empty in development", () => {
    expect(resolvePrivyAppId(undefined, "development")).toBe(
      PRIVY_APP_ID_DEV_PLACEHOLDER,
    );
    expect(PRIVY_APP_ID_DEV_PLACEHOLDER.length).toBe(25);
  });

  it("[privy-app-id-resolve-prod-empty] returns empty when env empty in production", () => {
    expect(resolvePrivyAppId("", "production")).toBe("");
  });

  it("[privy-app-id-well-formed] accepts exactly 25 characters", () => {
    expect(isPrivyAppIdWellFormed(PRIVY_APP_ID_DEV_PLACEHOLDER)).toBe(true);
    expect(isPrivyAppIdWellFormed("")).toBe(false);
    expect(isPrivyAppIdWellFormed("short")).toBe(false);
  });
});
