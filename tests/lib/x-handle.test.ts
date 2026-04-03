import { formatXHandle, isValidXHandle, normalizeXHandle } from "@/lib/x-handle";

describe("x-handle helpers", () => {
  it("[lib-x-handle-normalization] trims whitespace and strips leading at-signs", () => {
    expect(normalizeXHandle("  @dopamyn_dev  ")).toBe("dopamyn_dev");
    expect(normalizeXHandle("@@@builder")).toBe("builder");
    expect(normalizeXHandle(null)).toBe("");
  });

  it("[lib-x-handle-formatting] formats only non-empty handles with a single at-sign", () => {
    expect(formatXHandle("dopamyn_dev")).toBe("@dopamyn_dev");
    expect(formatXHandle("@dopamyn_dev")).toBe("@dopamyn_dev");
    expect(formatXHandle("   ")).toBe("");
  });

  it("[lib-x-handle-validation] accepts valid handles and rejects invalid ones", () => {
    expect(isValidXHandle("@dopamyn_dev")).toBe(true);
    expect(isValidXHandle("abc123_")).toBe(true);
    expect(isValidXHandle("contains space")).toBe(false);
    expect(isValidXHandle("this_handle_is_way_too_long")).toBe(false);
  });
});
