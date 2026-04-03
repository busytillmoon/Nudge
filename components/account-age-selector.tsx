"use client";

import React from "react";
import { Clock } from "@/components/icons";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AccountAgeSelectorProps {
  ageInMonths?: number;
  onChange: (age: number | undefined) => void;
  placeholder?: string;
  className?: string;
}

export function AccountAgeSelector({
  ageInMonths,
  onChange,
  placeholder = "e.g. 6",
  className,
}: AccountAgeSelectorProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numValue = value === "" ? undefined : parseInt(value, 10);

    // Validate the input
    if (numValue !== undefined && (numValue < 1 || numValue > 120)) {
      return; // Don't update if out of valid range
    }

    onChange(numValue);
  };

  return (
    <div className={className}>
      {/* Input Field */}
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <Clock className="w-4 h-4 text-tertiary-text" />
        </div>
        <Input
          type="number"
          value={ageInMonths || ""}
          onChange={handleChange}
          placeholder="Enter months or use quick select"
          min={1}
          max={120}
          className="h-9 pl-10 pr-3 text-sm bg-surface-secondary-bg border-subtle-border rounded-lg text-primary-text placeholder:text-tertiary-text focus:border-red focus:outline-none transition-all"
        />
      </div>

      {/* Predefined Age Buttons */}
      <div className="flex gap-2 mt-2">
        <Button
          type="button"
          variant="outline"
          
          onClick={() => onChange(3)}
          className={`h-7 px-2 text-xs border-subtle-border hover:border-red hover:bg-secondary-bg transition-all ${
            ageInMonths === 3
              ? "text-primary-text border-red"
              : "text-tertiary-text"
          }`}
        >
          3 months
        </Button>
        <Button
          type="button"
          variant="outline"
          
          onClick={() => onChange(6)}
          className={`h-7 px-2 text-xs border-subtle-border hover:border-red hover:bg-secondary-bg transition-all ${
            ageInMonths === 6
              ? "text-primary-text border-red"
              : "text-tertiary-text"
          }`}
        >
          6 months
        </Button>
        <Button
          type="button"
          variant="outline"
          
          onClick={() => onChange(12)}
          className={`h-7 px-2 text-xs border-subtle-border hover:border-red hover:bg-secondary-bg transition-all ${
            ageInMonths === 12
              ? "text-primary-text border-red"
              : "text-tertiary-text"
          }`}
        >
          12 months
        </Button>
      </div>
    </div>
  );
}
