"use client";

import React from "react";
import FansTable from "./FansTable";
import type * as Ttable from "@tanstack/react-table";
import type { Fan } from "@/features/competitors/types";

interface CommonFansProps {
    watchlistShortId: string;
    competitorImageMap: Map<string, string>;
    searchTerm?: string;
    onTableInstance?: (table: Ttable.Table<Fan> | null) => void;
    onTotalCountChange?: (count: number) => void;
}

export default function CommonFans({
    watchlistShortId,
    competitorImageMap,
    searchTerm,
    onTableInstance,
    onTotalCountChange,
}: CommonFansProps) {
    return (
        <FansTable
            watchlistShortId={watchlistShortId}
            competitorImageMap={competitorImageMap}
            searchTerm={searchTerm}
            onTableInstance={onTableInstance}
            onTotalCountChange={onTotalCountChange}
        />
    );
}
