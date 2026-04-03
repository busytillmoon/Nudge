import {
  getCountryFlagEmoji,
  getCountryFlagEmojiForLocation,
} from "@/features/events/countryFlag";

describe("country flag helpers", () => {
  it("[events-country-flag-explicit-country] resolves flags from country names and ISO codes", () => {
    expect(getCountryFlagEmoji("United States")).toBe("🇺🇸");
    expect(getCountryFlagEmoji("de")).toBe("🇩🇪");
    expect(getCountryFlagEmoji("")).toBeNull();
  });

  it("[events-country-flag-location-fallback] falls back from city to country when country is missing", () => {
    expect(getCountryFlagEmojiForLocation(null, "Berlin")).toBe("🇩🇪");
    expect(getCountryFlagEmojiForLocation(undefined, "Toronto")).toBe("🇨🇦");
    expect(getCountryFlagEmojiForLocation(undefined, "Unknown City")).toBeNull();
  });
});
