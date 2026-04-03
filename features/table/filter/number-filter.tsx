import { FilterSuggestionInput } from "@/components/ui/filter-suggestion-input";
import { PopoverContent } from "@/components/ui/popover";
import { getMeta, isFilterValue, setFilterValue } from "@/features/table/utils";
import type * as Ttable from "@tanstack/react-table";
import { getNumericInputSuggestions } from "@/lib/filter-suggestions";
import { cn } from "@/lib/utils";
import { ComponentProps } from "react";

type Preset = {
  label?: string; // Optional - auto-generated from min/max if not provided
  min?: number;
  max?: number;
};

type NumberFilterProps<TData> = {
  table: Ttable.Table<TData>;
  columnId: string;
  presets?: Preset[];
} & ComponentProps<typeof PopoverContent>;

// Helper to generate label from min/max
function generatePresetLabel(preset: Preset): string {
  if (preset.label) return preset.label;

  const hasMin = preset.min !== undefined;
  const hasMax = preset.max !== undefined;

  if (hasMin && hasMax) {
    return `${preset.min} - ${preset.max}`;
  }
  if (hasMin) {
    return `≥ ${preset.min}`;
  }
  if (hasMax) {
    return `≤ ${preset.max}`;
  }
  return "Any";
}

function NumberFilter<TData>({
  table,
  columnId,
  presets,
  ...rest
}: NumberFilterProps<TData>) {
  const column = table.getColumn(columnId);
  const filterValue = column?.getFilterValue();

  // Extract current min/max from filter value
  const [currentMin, currentMax] = (() => {
    if (!isFilterValue(filterValue) || filterValue.type !== "number-range") {
      return ["", ""];
    }
    return filterValue.value;
  })();

  const label = getMeta(column, "label") ?? column?.id;
  const suggestions = getNumericInputSuggestions({
    fieldId: columnId,
    label: String(label ?? columnId),
  });

  const setRange = (min: string, max: string) => {
    if (min === "" && max === "") {
      column?.setFilterValue(undefined);
      return;
    }
    setFilterValue(column, {
      type: "number-range",
      value: [min, max],
    });
  };

  const handlePresetClick = (preset: Preset) => {
    setRange(
      preset.min !== undefined ? String(preset.min) : "",
      preset.max !== undefined ? String(preset.max) : "",
    );
  };

  const isPresetActive = (preset: Preset) => {
    const presetMin = preset.min !== undefined ? String(preset.min) : "";
    const presetMax = preset.max !== undefined ? String(preset.max) : "";
    return currentMin === presetMin && currentMax === presetMax;
  };

  return (
    <PopoverContent
      className="p-2 border-subtle-border bg-secondary-bg w-64"
      {...rest}
    >
      <p className="text-sm mb-2">Filter {String(label)}</p>

      {/* Presets */}
      {presets && presets.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {presets.map((preset, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handlePresetClick(preset)}
              className={cn(
                "px-2 py-1 text-xs rounded-md transition-colors",
                isPresetActive(preset)
                  ? "bg-primary-bg text-primary-text"
                  : "bg-subtle-bg text-secondary-text hover:bg-subtle-bg/80",
              )}
            >
              {generatePresetLabel(preset)}
            </button>
          ))}
        </div>
      )}

      {/* Min/Max inputs */}
      <div className="flex gap-2 items-center">
        <FilterSuggestionInput
          type="number"
          placeholder="Min"
          value={currentMin}
          onValueChange={(nextValue) => setRange(nextValue, currentMax)}
          suggestions={suggestions}
          containerClassName="flex-1"
          className="flex-1"
        />
        <span className="text-secondary-text text-sm">to</span>
        <FilterSuggestionInput
          type="number"
          placeholder="Max"
          value={currentMax}
          onValueChange={(nextValue) => setRange(currentMin, nextValue)}
          suggestions={suggestions}
          containerClassName="flex-1"
          className="flex-1"
        />
      </div>

      <div role="spacer" className="h-3" />
    </PopoverContent>
  );
}

export { NumberFilter };
export type { Preset as NumberFilterPreset };
