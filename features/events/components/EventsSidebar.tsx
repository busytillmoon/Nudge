"use client";

import { useEffect, useMemo, useState } from "react";
import { useTheme } from "next-themes";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { getCountryFlagEmojiForLocation } from "../countryFlag";
import { cn } from "@/lib/utils";
import type { EventListItem } from "../types";

/* ── Helpers ── */

type SidebarCityCount = {
  city: string;
  eventCount: number;
};

function getEventDates(events: EventListItem[]): Set<string> {
  const dates = new Set<string>();
  for (const e of events) {
    const raw = e.startDateTime ?? e.eventDate;
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) continue;
    dates.add(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    );
  }
  return dates;
}

function getEventCities(events: EventListItem[]): Map<string, number> {
  const cities = new Map<string, number>();
  for (const e of events) {
    const city = e.city;
    if (!city) continue;
    cities.set(city, (cities.get(city) ?? 0) + 1);
  }
  return cities;
}

function normalizeDateKeys(dateKeys: string[]): Set<string> {
  const dates = new Set<string>();
  for (const raw of dateKeys) {
    if (!raw) continue;
    const normalized = raw.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
      dates.add(normalized);
    }
  }
  return dates;
}

function normalizeCityCounts(cityCounts: SidebarCityCount[]): Map<string, number> {
  const cities = new Map<string, number>();
  for (const item of cityCounts) {
    if (!item.city) continue;
    cities.set(item.city, item.eventCount);
  }
  return cities;
}

const DAY_NAMES = ["S", "M", "T", "W", "T", "F", "S"] as const;

function formatCount(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function firstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

/* ── City → lat/lng lookup ── */

const CITY_COORDS: Record<string, [number, number]> = {
  "Singapore": [1.3521, 103.8198],
  "Berlin": [52.52, 13.405],
  "London": [51.5074, -0.1278],
  "New York": [40.7128, -74.006],
  "San Francisco": [37.7749, -122.4194],
  "Dubai": [25.2048, 55.2708],
  "Abu Dhabi": [24.4539, 54.3773],
  "Hong Kong": [22.3193, 114.1694],
  "Tokyo": [35.6762, 139.6503],
  "Seoul": [37.5665, 126.978],
  "Bangkok": [13.7563, 100.5018],
  "Paris": [48.8566, 2.3522],
  "Lisbon": [38.7223, -9.1393],
  "Denver": [39.7392, -104.9903],
  "Miami": [25.7617, -80.1918],
  "Austin": [30.2672, -97.7431],
  "Buenos Aires": [-34.6037, -58.3816],
  "Istanbul": [41.0082, 28.9784],
  "Cannes": [43.5528, 7.0174],
  "Bruxelles": [50.8503, 4.3517],
  "Brussels": [50.8503, 4.3517],
  "Şişli": [41.06, 28.987],
  "Beyoğlu": [41.0322, 28.9769],
  "Watermael-Boitsfort": [50.7989, 4.4119],
  "Zurich": [47.3769, 8.5417],
  "Mumbai": [19.076, 72.8777],
  "Bangalore": [12.9716, 77.5946],
  "Lagos": [6.5244, 3.3792],
  "Nairobi": [-1.2921, 36.8219],
  "São Paulo": [-23.5505, -46.6333],
  "Mexico City": [19.4326, -99.1332],
  "Taipei": [25.033, 121.5654],
  "Sydney": [-33.8688, 151.2093],
  "Melbourne": [-37.8136, 144.9631],
  "Toronto": [43.6532, -79.3832],
  "Vancouver": [49.2827, -123.1207],
  "Amsterdam": [52.3676, 4.9041],
  "Barcelona": [41.3874, 2.1686],
  "Madrid": [40.4168, -3.7038],
  "Cape Town": [-33.9249, 18.4241],
  "Bogotá": [4.711, -74.0721],
  "Lima": [-12.0464, -77.0428],
  "Shanghai": [31.2304, 121.4737],
  "Beijing": [39.9042, 116.4074],
  "Kuala Lumpur": [3.139, 101.6869],
  "Jakarta": [-6.2088, 106.8456],
  "Manila": [14.5995, 120.9842],
  "Prague": [50.0755, 14.4378],
  "Zug": [47.1724, 8.5173],
  "Tel Aviv": [32.0853, 34.7818],
  "Riyadh": [24.7136, 46.6753],
  "Doha": [25.2854, 51.531],
  "Kyiv": [50.4501, 30.5234],
  "Warsaw": [52.2297, 21.0122],
  "Vienna": [48.2082, 16.3738],
  "Oslo": [59.9139, 10.7522],
  "Helsinki": [60.1699, 24.9384],
  "Stockholm": [59.3293, 18.0686],
  "Copenhagen": [55.6761, 12.5683],
  "Bucharest": [44.4268, 26.1025],
  "Athens": [37.9838, 23.7275],
  "Rome": [41.9028, 12.4964],
  "Milan": [45.4642, 9.19],
  "Munich": [48.1351, 11.582],
  "Frankfurt": [50.1109, 8.6821],
  "Düsseldorf": [51.2277, 6.7735],
  "Hamburg": [53.5511, 9.9937],
  "Davos": [46.8027, 9.836],
  "Mougins": [43.6057, 6.9946],
  "Montréal": [45.5017, -73.5673],
  "Montreal": [45.5017, -73.5673],
};

/* ── Mini Calendar ── */

function MiniCalendar({
  dateKeys,
  viewMode,
  onViewModeChange,
  onDateClick,
}: {
  dateKeys: string[];
  viewMode: "upcoming" | "past";
  onViewModeChange: (mode: "upcoming" | "past") => void;
  onDateClick?: (dateKey: string) => void;
}) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const eventDates = useMemo(() => normalizeDateKeys(dateKeys), [dateKeys]);

  const today = useMemo(() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  }, []);

  const totalDays = daysInMonth(viewYear, viewMonth);
  const startDay = firstDayOfMonth(viewYear, viewMonth);

  const prevMonthDays = daysInMonth(
    viewMonth === 0 ? viewYear - 1 : viewYear,
    viewMonth === 0 ? 11 : viewMonth - 1
  );

  const monthLabel = new Intl.DateTimeFormat("en", { month: "long" }).format(
    new Date(viewYear, viewMonth, 1)
  );

  const goToPrev = () => {
    if (viewMonth === 0) { setViewYear(viewYear - 1); setViewMonth(11); }
    else setViewMonth(viewMonth - 1);
  };
  const goToNext = () => {
    if (viewMonth === 11) { setViewYear(viewYear + 1); setViewMonth(0); }
    else setViewMonth(viewMonth + 1);
  };
  const goToToday = () => { setViewYear(now.getFullYear()); setViewMonth(now.getMonth()); };

  const cells: Array<{
    day: number; dateKey: string; isCurrentMonth: boolean; isToday: boolean; hasEvent: boolean;
  }> = [];

  for (let i = startDay - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const m = viewMonth === 0 ? 12 : viewMonth;
    const y = viewMonth === 0 ? viewYear - 1 : viewYear;
    const dateKey = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ day, dateKey, isCurrentMonth: false, isToday: dateKey === today, hasEvent: eventDates.has(dateKey) });
  }
  for (let day = 1; day <= totalDays; day++) {
    const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ day, dateKey, isCurrentMonth: true, isToday: dateKey === today, hasEvent: eventDates.has(dateKey) });
  }
  const remaining = 7 - (cells.length % 7);
  if (remaining < 7) {
    for (let day = 1; day <= remaining; day++) {
      const m = viewMonth === 11 ? 1 : viewMonth + 2;
      const y = viewMonth === 11 ? viewYear + 1 : viewYear;
      const dateKey = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({ day, dateKey, isCurrentMonth: false, isToday: dateKey === today, hasEvent: eventDates.has(dateKey) });
    }
  }

  return (
    <div className="rounded-2xl border border-[var(--primary-border)] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] dark:bg-[var(--table-chip-bg)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.2)] p-4">
      <div className="flex items-center justify-between pb-3">
        <h3 className="text-sm font-bold text-primary-text">{monthLabel}</h3>
        <div className="flex items-center gap-1">
          <button type="button" onClick={goToPrev} className="inline-flex h-6 w-6 items-center justify-center rounded-md text-tertiary-text transition-colors hover:bg-secondary-bg hover:text-primary-text" aria-label="Previous month">
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={goToToday} className="h-1.5 w-1.5 rounded-full bg-tertiary-text transition-colors hover:bg-primary-text" aria-label="Go to today" />
          <button type="button" onClick={goToNext} className="inline-flex h-6 w-6 items-center justify-center rounded-md text-tertiary-text transition-colors hover:bg-secondary-bg hover:text-primary-text" aria-label="Next month">
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {DAY_NAMES.map((name, i) => (
          <div key={i} className="py-1 text-[11px] font-semibold text-tertiary-text">{name}</div>
        ))}
        {cells.map((cell, i) => (
          <div
            key={i}
            className={cn("flex flex-col items-center py-0.5", cell.hasEvent && cell.isCurrentMonth && "cursor-pointer")}
            onClick={() => { if (cell.hasEvent && cell.isCurrentMonth && onDateClick) onDateClick(cell.dateKey); }}
          >
            <span className={cn(
              "flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium transition-colors",
              !cell.isCurrentMonth && "text-tertiary-text/40",
              cell.isCurrentMonth && !cell.isToday && "text-primary-text",
              cell.isToday && "bg-[var(--red)] text-white font-bold",
              cell.hasEvent && !cell.isToday && cell.isCurrentMonth && "font-bold",
              cell.hasEvent && cell.isCurrentMonth && !cell.isToday && "hover:bg-[color-mix(in_srgb,var(--red)_10%,transparent)]"
            )}>
              {cell.day}
            </span>
            {cell.hasEvent && (
              <span className={cn("mt-0.5 h-1 w-1 rounded-full", cell.isToday ? "bg-white/70" : "bg-[var(--red)]")} />
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex rounded-lg border border-[var(--table-chip-border)] bg-[var(--primary-bg)] p-0.5">
        <button type="button" onClick={() => onViewModeChange("upcoming")} className={cn("flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors", viewMode === "upcoming" ? "bg-[var(--table-chip-bg)] text-primary-text shadow-sm" : "text-tertiary-text hover:text-secondary-text")}>
          Upcoming
        </button>
        <button type="button" onClick={() => onViewModeChange("past")} className={cn("flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors", viewMode === "past" ? "bg-[var(--table-chip-bg)] text-primary-text shadow-sm" : "text-tertiary-text hover:text-secondary-text")}>
          Past
        </button>
      </div>
    </div>
  );
}

/* ── World Dot Map ── */

// Ray-casting point-in-polygon. poly is array of [lat, lng] pairs.
function pip(lat: number, lng: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

// Continent polygons as [lat, lng] pairs
const CONT_POLYS: [number, number][][] = [
  // North America
  [[70,-142],[72,-96],[64,-64],[47,-52],[44,-65],[41,-70],[40,-74],[35,-75],
   [25,-81],[21,-87],[15,-88],[9,-79],[8,-77],[15,-93],[23,-110],[30,-113],
   [32,-117],[37,-123],[42,-124],[48,-124],[54,-130],[57,-135],[58,-153],
   [55,-163],[63,-163],[70,-142]],
  // Greenland
  [[76,-73],[72,-55],[61,-44],[65,-40],[72,-22],[76,-18],[83,-30],[83,-70]],
  // South America
  [[12,-73],[8,-77],[0,-80],[-5,-81],[-18,-70],[-30,-72],[-40,-73],
   [-55,-68],[-55,-63],[-42,-63],[-38,-57],[-23,-43],[-5,-35],
   [0,-50],[5,-52],[8,-60],[10,-62],[12,-72]],
  // Eurasia
  [[72,28],[62,5],[58,-5],[50,-5],[44,-9],[36,-9],[36,-5],[43,5],[38,15],
   [38,22],[37,28],[37,36],[30,32],[22,38],[12,44],[22,57],[22,63],[8,77],
   [10,80],[22,88],[12,101],[2,104],[22,114],[28,122],[35,140],[45,142],
   [52,142],[60,163],[68,175],[72,140],[72,100],[72,55],[72,28]],
  // Africa
  [[37,-5],[37,10],[30,32],[22,38],[11,51],[0,42],[-10,40],[-25,35],
   [-35,20],[-35,18],[-22,14],[-10,13],[0,9],[5,2],[5,-5],[9,-15],
   [14,-17],[21,-17],[35,-6],[37,-5]],
  // Australia
  [[-14,135],[-16,129],[-22,114],[-32,115],[-38,146],[-38,149],[-28,153],[-20,148]],
  // Antarctica
  [[-68,-180],[-68,180],[-90,180],[-90,-180]],
];

// Pre-compute a 36×18 dot-grid land mask (10° per cell).
// ViewBox is 0 0 360 180 — city coords map as: x = lng+180, y = 90-lat.
const DOT_COLS = 36, DOT_ROWS = 18, DOT_CELL = 10;
const LAND_MASK: boolean[][] = Array.from({ length: DOT_ROWS }, (_, row) =>
  Array.from({ length: DOT_COLS }, (_, col) => {
    const lat = 90 - (row + 0.5) * DOT_CELL;
    const lng = (col + 0.5) * DOT_CELL - 180;
    return CONT_POLYS.some(poly => pip(lat, lng, poly));
  })
);

function WorldMap({
  cityCounts,
  selectedCity,
  onCityClick,
}: {
  cityCounts: SidebarCityCount[];
  selectedCity?: string;
  onCityClick: (city: string) => void;
}) {
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = !mounted || resolvedTheme !== "light";

  const cities = useMemo(() => normalizeCityCounts(cityCounts), [cityCounts]);
  const sortedCities = useMemo(
    () => [...cities.entries()].sort((a, b) => b[1] - a[1]),
    [cities]
  );
  const topCities = useMemo(() => sortedCities.slice(0, 8), [sortedCities]);
  const maxCount = useMemo(
    () => (sortedCities.length > 0 ? sortedCities[0][1] : 1),
    [sortedCities]
  );

  // City markers in the 360×180 viewBox (x = lng+180, y = 90-lat)
  const markers = useMemo(() => {
    return sortedCities
      .filter(([city]) => CITY_COORDS[city])
      .map(([city, count]) => {
        const [lat, lng] = CITY_COORDS[city];
        const x = lng + 180;
        const y = 90 - lat;
        const normalized = Math.log(count + 1) / Math.log(maxCount + 1);
        const r = 4 + normalized * 5;
        return { city, count, x, y, r };
      });
  }, [sortedCities, maxCount]);

  const dotColor = isDark ? "#1e2535" : "#b0c4d4";
  const bgColor  = isDark ? "#0c0e14" : "#e4edf5";

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--primary-border)] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] dark:bg-[var(--table-chip-bg)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.2)]">
      {/* Dot-matrix world map */}
      <div className="relative w-full" style={{ paddingBottom: "50%" }}>
        <svg
          viewBox="0 0 360 180"
          className="absolute inset-0 h-full w-full"
          style={{ background: bgColor }}
        >
          {/* Land dots */}
          {LAND_MASK.map((row, ri) =>
            row.map((isLand, ci) => {
              if (!isLand) return null;
              const cx = ci * DOT_CELL + DOT_CELL / 2;
              const cy = ri * DOT_CELL + DOT_CELL / 2;
              return (
                <rect
                  key={`${ri}-${ci}`}
                  x={cx - 3} y={cy - 3}
                  width={6} height={6}
                  rx={1.5}
                  fill={dotColor}
                />
              );
            })
          )}

          {/* City markers */}
          {markers.map(({ city, x, y, r }) => {
            const active = selectedCity === city || hoveredCity === city;
            return (
              <g
                key={city}
                style={{ cursor: "pointer" }}
                onClick={() => onCityClick(city)}
                onMouseEnter={() => { setHoveredCity(city); setTooltipPos({ x, y }); }}
                onMouseLeave={() => { setHoveredCity(null); setTooltipPos(null); }}
              >
                {/* Outer glow */}
                <circle cx={x} cy={y} r={r * 3} fill="var(--red)" opacity={active ? 0.18 : 0.08} />
                {/* Ring */}
                <circle cx={x} cy={y} r={r * 1.8} fill="none" stroke="var(--red)" strokeWidth="0.8" opacity={active ? 0.55 : 0.25} />
                {/* Core */}
                <circle cx={x} cy={y} r={r} fill="var(--red)" opacity={active ? 1 : 0.85} />
                {/* Glint */}
                <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.3} fill="white" opacity={0.35} />
              </g>
            );
          })}
        </svg>

        {/* Tooltip */}
        {hoveredCity && tooltipPos && (() => {
          const count = cities.get(hoveredCity) ?? 0;
          const flag = getCountryFlagEmojiForLocation(null, hoveredCity);
          const xPct = (tooltipPos.x / 360) * 100;
          const yPct = (tooltipPos.y / 180) * 100;
          const tx = xPct > 68 ? "-100%" : xPct < 32 ? "0%" : "-50%";
          const ty = yPct < 28 ? "calc(0% + 10px)" : "calc(-100% - 10px)";
          return (
            <div
              className={cn(
                "pointer-events-none absolute z-30 rounded-xl border px-3.5 py-2.5 shadow-xl",
                isDark
                  ? "border-white/12 bg-[#16181f] text-white"
                  : "border-black/8 bg-white text-[#111318] shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
              )}
              style={{ left: `${xPct}%`, top: `${yPct}%`, transform: `translate(${tx}, ${ty})` }}
            >
              <div className="flex items-center gap-2">
                {flag && <span className="text-[15px] leading-none">{flag}</span>}
                <span className="text-[13px] font-semibold leading-tight tracking-tight">{hoveredCity}</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--red)]" />
                <span className={cn("text-[11px] font-medium tabular-nums", isDark ? "text-white/50" : "text-black/45")}>
                  {count} {count === 1 ? "event" : "events"}
                </span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* City pills */}
      <div className="border-t border-[var(--table-chip-border)] p-3">
        <div className="flex flex-wrap gap-1.5">
          {topCities.map(([city, count]) => {
            const flag = getCountryFlagEmojiForLocation(null, city);
            return (
              <button
                key={city}
                type="button"
                onClick={() => onCityClick(city)}
                className={cn(
                  "group/pin inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-all hover:scale-[1.02] hover:shadow-sm",
                  selectedCity === city
                    ? "border-[color-mix(in_srgb,var(--red)_40%,transparent)] bg-[color-mix(in_srgb,var(--red)_10%,transparent)] text-[var(--red)]"
                    : "border-[var(--table-chip-border)] bg-[var(--primary-bg)] text-primary-text hover:border-[color-mix(in_srgb,var(--red)_20%,transparent)] hover:bg-[color-mix(in_srgb,var(--red)_5%,transparent)]"
                )}
              >
                {flag ? (
                  <span className="text-sm leading-none" aria-hidden>{flag}</span>
                ) : (
                  <span className="relative flex h-1.5 w-1.5">
                    <span className={cn("absolute inline-flex h-full w-full rounded-full opacity-40", selectedCity === city ? "animate-ping bg-[var(--red)]" : "bg-emerald-500")} />
                    <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", selectedCity === city ? "bg-[var(--red)]" : "bg-emerald-500")} />
                  </span>
                )}
                <span className="text-[13px] font-medium">{city}</span>
                <span className="text-[10px] text-tertiary-text">{count}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-[11px] font-medium text-tertiary-text">
          {cities.size} {cities.size === 1 ? "city" : "cities"} &middot;{" "}
          {[...cities.values()].reduce((s, n) => s + n, 0)} events with locations
        </p>
      </div>
    </div>
  );
}

/* ── Main Sidebar ── */

export default function EventsSidebar({
  events,
  dateKeys,
  cityCounts,
  viewMode,
  onViewModeChange,
  onDateClick,
  selectedCity,
  onCityClick,
}: {
  events?: EventListItem[];
  dateKeys?: string[];
  cityCounts?: SidebarCityCount[];
  viewMode: "upcoming" | "past";
  onViewModeChange: (mode: "upcoming" | "past") => void;
  onDateClick?: (dateKey: string) => void;
  selectedCity?: string;
  onCityClick?: (city: string) => void;
}) {
  const effectiveDateKeys = useMemo(() => {
    if (dateKeys && dateKeys.length > 0) return dateKeys;
    return [...getEventDates(events ?? [])];
  }, [dateKeys, events]);

  const effectiveCityCounts = useMemo(() => {
    if (cityCounts && cityCounts.length > 0) return cityCounts;
    return [...getEventCities(events ?? [])].map(([city, eventCount]) => ({
      city,
      eventCount,
    }));
  }, [cityCounts, events]);

  return (
    <div className="space-y-4">
      <MiniCalendar
        dateKeys={effectiveDateKeys}
        viewMode={viewMode}
        onViewModeChange={onViewModeChange}
        onDateClick={onDateClick}
      />
      <WorldMap
        cityCounts={effectiveCityCounts}
        selectedCity={selectedCity}
        onCityClick={onCityClick ?? (() => {})}
      />
    </div>
  );
}
