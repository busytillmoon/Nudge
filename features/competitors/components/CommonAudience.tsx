"use client";

import React from "react";
import CommonFollowersTable from "./CommonFollowersTable";
import type * as Ttable from "@tanstack/react-table";
import type { CommonFollower } from "@/features/competitors/types";
import type { CommonFollowersFilters } from "@/features/competitors/api";

interface CommonAudienceProps {
    watchlistShortId: string;
    competitorImageMap: Map<string, string>;
    viewerHandle?: string;
    filters?: CommonFollowersFilters;
    onFiltersChange?: (filters: CommonFollowersFilters) => void;
    onTableInstance?: (table: Ttable.Table<CommonFollower> | null) => void;
    onTotalCountChange?: (count: number) => void;
    treatNotFoundAsProcessing?: boolean;
}

export default function CommonAudience({
    watchlistShortId,
    competitorImageMap,
    viewerHandle,
    filters,
    onFiltersChange,
    onTableInstance,
    onTotalCountChange,
    treatNotFoundAsProcessing = false,
}: CommonAudienceProps) {
    return (
        <CommonFollowersTable
            watchlistShortId={watchlistShortId}
            competitorImageMap={competitorImageMap}
            viewerHandle={viewerHandle}
            filters={filters}
            onFiltersChange={onFiltersChange}
            onTableInstance={onTableInstance}
            onTotalCountChange={onTotalCountChange}
            treatNotFoundAsProcessing={treatNotFoundAsProcessing}
        />
    );
}
