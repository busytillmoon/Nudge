"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { X, MapPin, Plus, Loader2 } from "@/components/icons";
import { cn } from "@/lib/utils";

interface LocationSelectorProps {
  locations: string[];
  onChange: (locations: string[]) => void;
  placeholder?: string;
  className?: string;
  maxLocations?: number;
}

interface Location {
  id?: string;
  name: string;
  code?: string;
}

export default function LocationSelector({
  locations,
  onChange,
  placeholder = "Search and select locations",
  className,
  maxLocations = 10,
}: LocationSelectorProps) {
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [availableLocations, setAvailableLocations] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch locations from API
  useEffect(() => {
    const fetchLocations = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/locations");
        if (!response.ok) {
          throw new Error("Failed to fetch locations");
        }
        const data = await response.json();

        // Handle different response formats
        // Priority: data.data.locations > data.locations > data.data > data (if array)
        let locationsList: any[] = [];

        if (data?.data?.locations && Array.isArray(data.data.locations)) {
          locationsList = data.data.locations;
        } else if (data?.data && Array.isArray(data.data)) {
          locationsList = data.data;
        } else if (data?.locations && Array.isArray(data.locations)) {
          locationsList = data.locations;
        } else if (Array.isArray(data)) {
          locationsList = data;
        }

        console.log("Fetched locations:", locationsList); // Debug log

        // Normalize location objects to have name property
        const normalizedLocations = locationsList.map((loc: any) => ({
          id: loc.id || loc.code || loc.name,
          name: loc.name || loc,
          code: loc.code || loc.id,
        }));

        setAvailableLocations(normalizedLocations);
      } catch (err) {
        console.error("Error fetching locations:", err);
        setError("Failed to load locations. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchLocations();
  }, []);

  // Filter suggestions based on input with debounce
  const filteredSuggestions = useMemo(() => {
    if (!inputValue.trim()) {
      // Show first 20 locations when no search input
      return availableLocations
        .filter((loc) => !locations.includes(loc.name))
        .slice(0, 20);
    }

    const searchLower = inputValue.toLowerCase();
    return availableLocations
      .filter(
        (loc) =>
          (loc.name.toLowerCase().includes(searchLower) ||
            loc.code?.toLowerCase().includes(searchLower)) &&
          !locations.includes(loc.name)
      )
      .slice(0, 20);
  }, [inputValue, availableLocations, locations]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const addLocation = (location: string) => {
    const trimmedLocation = location.trim();
    if (
      trimmedLocation &&
      !locations.includes(trimmedLocation) &&
      (!maxLocations || locations.length < maxLocations)
    ) {
      onChange([...locations, trimmedLocation]);
      setInputValue("");
      setShowSuggestions(false);
    }
  };

  const removeLocation = (locationToRemove: string) => {
    onChange(locations.filter((loc) => loc !== locationToRemove));
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      addLocation(inputValue);
    } else if (e.key === "Backspace" && !inputValue && locations.length > 0) {
      removeLocation(locations[locations.length - 1]);
    }
  };

  const handleInputFocus = () => {
    setShowSuggestions(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    // Debounce search API call if needed (for now we filter client-side)
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setShowSuggestions(true);
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative w-full space-y-2", className)}
    >
      {/* Selected Locations Tags */}
      {locations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {locations.map((location, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-bg border border-red rounded-md text-xs text-red"
            >
              {location}
              <button
                type="button"
                onClick={() => removeLocation(location)}
                className="hover:text-red hover:bg-red-bg rounded transition-colors"
                aria-label={`Remove ${location}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Input Field - Matches other form inputs */}
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <MapPin className="w-4 h-4 text-tertiary-text" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          disabled={locations.length >= maxLocations}
          className={cn(
            "w-full h-9 pl-10 pr-3 text-sm bg-surface-secondary-bg border border-subtle-border rounded-lg",
            "text-primary-text placeholder:text-tertiary-text",
            "focus:border-red focus:outline-none transition-all",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            showSuggestions && "border-red"
          )}
        />
      </div>

      {/* Suggestions Dropdown */}
      {showSuggestions && (
        <div className="absolute z-50 w-full mt-1 bg-secondary-bg border border-card-border rounded-lg shadow-xl max-h-[240px] overflow-y-auto animate-in fade-in-0 slide-in-from-top-2 duration-200">
          <div className="p-1">
            {isLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin text-tertiary-text" />
                <span className="ml-2 text-sm text-tertiary-text">
                  Loading locations...
                </span>
              </div>
            ) : error ? (
              <div className="px-3 py-2 text-xs text-red bg-red-bg rounded border border-red">
                {error}
              </div>
            ) : filteredSuggestions.length > 0 ? (
              filteredSuggestions.map((location, index) => (
                <button
                  key={location.id || location.name || index}
                  type="button"
                  onClick={() => addLocation(location.name)}
                  className="w-full text-left px-3 py-2 text-sm text-secondary-text hover:bg-surface-secondary-bg rounded-md transition-colors flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-tertiary-text" />
                  <span className="flex-1">{location.name}</span>
                  {location.code && (
                    <span className="text-xs text-tertiary-text">
                      {location.code}
                    </span>
                  )}
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-sm text-tertiary-text">
                No locations found matching &quot;{inputValue}&quot;
              </div>
            )}
          </div>
        </div>
      )}

      {/* Helper text */}
      {error && !showSuggestions && (
        <p className="text-xs text-red mt-1">{error}</p>
      )}
      {maxLocations && locations.length >= maxLocations && (
        <p className="text-xs text-tertiary-text">
          Maximum {maxLocations} locations reached
        </p>
      )}
      {locations.length > 0 && locations.length < maxLocations && (
        <p className="text-xs text-tertiary-text">
          {locations.length} of {maxLocations} locations selected
        </p>
      )}
    </div>
  );
}
