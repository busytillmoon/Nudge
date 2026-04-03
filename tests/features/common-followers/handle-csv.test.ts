import { parseHandlesFromCsvText } from "@/features/common-followers/handle-csv";

describe("parseHandlesFromCsvText", () => {
  it("[common-followers-handle-csv-header-and-dedupe] parses handles from headers, urls, and duplicate rows", () => {
    const csv = [
      "handle,name",
      "@Dopamyn,Alice",
      "https://x.com/dopamyn,Bob",
      "\"twitter.com/BuilderXYZ\",Carol",
      "@dopamyn,Duplicate",
    ].join("\n");

    expect(parseHandlesFromCsvText(csv)).toEqual({
      handles: ["dopamyn", "builderxyz"],
      invalidRows: 0,
    });
  });

  it("[common-followers-handle-csv-invalid-rows] counts invalid rows without losing valid handles", () => {
    const csv = [
      "username",
      "@valid_handle",
      "not a handle!",
      "https://x.com/this_handle_is_way_too_long",
    ].join("\n");

    expect(parseHandlesFromCsvText(csv)).toEqual({
      handles: ["valid_handle"],
      invalidRows: 2,
    });
  });
});
