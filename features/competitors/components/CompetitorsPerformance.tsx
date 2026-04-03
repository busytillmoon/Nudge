"use client";

import React from "react";
import CompetitorsWatchlistTable from "./CompetitorsWatchlistTable";
import type * as Ttable from "@tanstack/react-table";
import type { Competitor } from "@/features/competitors/types";

interface CompetitorsPerformanceProps {
    watchlistShortId: string;
    onTableInstance?: (table: Ttable.Table<Competitor> | null) => void;
}

export default function CompetitorsPerformance({ watchlistShortId, onTableInstance }: CompetitorsPerformanceProps) {
    return <CompetitorsWatchlistTable watchlistShortId={watchlistShortId} onTableInstance={onTableInstance} />;
}
