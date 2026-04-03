import {
  type QueryPayloadInput,
  validateQueryPayload,
} from "@/features/directory/query-engine/validation";

function createBasePayload(): QueryPayloadInput {
  return {
    accountType: "individual" as const,
    filters: {
      id: "root",
      logic: "AND" as const,
      filters: [
        {
          kind: "categorical" as const,
          fieldId: "company",
          operator: "includes_any" as const,
          values: ["dopamyn"],
        },
        {
          kind: "categorical" as const,
          fieldId: "role",
          operator: "includes_any" as const,
          values: ["founder"],
        },
      ],
      groups: [],
    },
    sort: {
      fieldId: "followers",
      direction: "desc" as const,
    },
    limit: 50,
  };
}

describe("validateQueryPayload", () => {
  it("[directory-query-validation-valid-payload] accepts a semantically valid payload", () => {
    expect(validateQueryPayload(createBasePayload())).toEqual({
      valid: true,
      errors: [],
    });
  });

  it("[directory-query-validation-missing-dependency] rejects dependent fields when the prerequisite is absent", () => {
    const payload = createBasePayload();
    payload.filters.filters = [
      {
        kind: "categorical",
        fieldId: "role",
        operator: "includes_any",
        values: ["founder"],
      },
    ];

    const result = validateQueryPayload(payload);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "MISSING_DEPENDENCY",
          path: "filters.filters[0].fieldId",
        }),
      ])
    );
  });

  it("[directory-query-validation-reference-account] rejects filters that require a reference account", () => {
    const payload = createBasePayload();
    payload.filters.filters = [
      {
        kind: "categorical",
        fieldId: "followed_author",
        operator: "includes_any",
        values: ["@vitalik"],
      },
    ];

    const result = validateQueryPayload(payload);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "MISSING_REFERENCE_ACCOUNT",
          path: "filters.filters[0].fieldId",
        }),
      ])
    );
  });

  it("[directory-query-validation-numeric-bounds] rejects invalid percentage and between bounds", () => {
    const payload = createBasePayload();
    payload.filters.filters = [
      {
        kind: "numeric",
        fieldId: "quality_score",
        operator: "between",
        value: 90,
        valueMax: 40,
      },
      {
        kind: "numeric",
        fieldId: "quality_score",
        operator: "gte",
        value: 120,
      },
    ];

    const result = validateQueryPayload(payload);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "INVALID_BOUNDS", path: "filters.filters[0]" }),
        expect.objectContaining({ code: "OUT_OF_RANGE", path: "filters.filters[1].value" }),
      ])
    );
  });

  it("[directory-query-validation-max-depth] rejects groups nested deeper than the supported maximum", () => {
    const payload = createBasePayload();
    payload.filters = {
      id: "root",
      logic: "AND",
      filters: [],
      groups: [
        {
          id: "group-1",
          logic: "AND",
          filters: [],
          groups: [
            {
              id: "group-2",
              logic: "AND",
              filters: [],
              groups: [
                {
                  id: "group-3",
                  logic: "AND",
                  filters: [],
                  groups: [
                    {
                      id: "group-4",
                      logic: "AND",
                      filters: [],
                      groups: [],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const result = validateQueryPayload(payload);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "MAX_DEPTH_EXCEEDED",
          path: "filters.groups[0].groups[0].groups[0]",
        }),
      ])
    );
  });
});
