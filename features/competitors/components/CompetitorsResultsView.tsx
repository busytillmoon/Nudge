"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useUser } from "@/lib/auth/context/user-context";
import { useWatchlist, useAuthorDetails, type AuthorDetailsResponse } from "@/features/competitors/api";
import { PlusIcon } from "@/components/icons";
import { PageHeaderIconChip } from "@/components/ui/page-header";
import { AddCompetitorDialog } from "./AddCompetitorDialog";
import CompetitorsPerformance from "./CompetitorsPerformance";
import StreamTable from "./StreamTable";
import CommonAudience from "./CommonAudience";
import PreTGETable from "./PreTGETable";
import FansTable from "./FansTable";
import { getNonSelfHandles } from "@/features/competitors/utils";

interface CompetitorsResultsViewProps {
    watchlistShortId: string | null;
    initialTab?: string; // Optional initial tab to open
}

export default function CompetitorsResultsView({ watchlistShortId, initialTab }: CompetitorsResultsViewProps) {
    const [activeTab, setActiveTab] = useState(initialTab || "watchlist");
    const [showAddDialog, setShowAddDialog] = useState(false);
    const { user } = useUser();
    
    // Update active tab when initialTab prop changes
    useEffect(() => {
        if (initialTab) {
            setActiveTab(initialTab);
        }
    }, [initialTab]);
    
    // Fetch watchlist to get competitor count and handles
    const { data: watchlistData } = useWatchlist(watchlistShortId || undefined);
    const watchlistHandles =
        watchlistData?.items?.map((item: { author_handle: string }) => item.author_handle) || [];
    const competitorHandles = useMemo(
        () => getNonSelfHandles(watchlistHandles, user?.x_handle),
        [watchlistHandles, user?.x_handle]
    );
    const competitorCount = competitorHandles.length;

    // Fetch author details to get profile images
    const authorDetailsQuery = useAuthorDetails(watchlistHandles, "followers_count_desc");

    // Create a map of handle -> profile_image_url
    const competitorImageMap = useMemo(() => {
        const map = new Map<string, string>();
        if (authorDetailsQuery.data && 'pages' in authorDetailsQuery.data) {
            const infiniteData = authorDetailsQuery.data as { pages: AuthorDetailsResponse[] };
            const allAuthors = infiniteData.pages.flatMap((page: AuthorDetailsResponse) => page.result || []);
            allAuthors.forEach((author: { author_handle?: string; profile_image_url?: string }) => {
                if (author.author_handle && author.profile_image_url) {
                    map.set(author.author_handle.toLowerCase(), author.profile_image_url);
                }
            });
        }
        return map;
    }, [authorDetailsQuery.data]);

    const handleTabClick = (tab: string) => {
        setActiveTab(tab);
    };

    // Empty state for first-time users with no competitor watchlist yet.
    if (!watchlistShortId) {
        return (
            <div className="min-h-[calc(100vh-56px)] max-w-6xl mx-auto sm:px-4 lg:px-4 py-4">
                <div className="rounded-[30px] border border-subtle-border bg-secondary-bg p-8 sm:p-10">
                    <h1 className="text-2xl font-bold text-primary-text mb-2">
                        <span className="flex items-center gap-2.5">
                            <PageHeaderIconChip iconSrc="/icons/binoculars-fill.svg" />
                            Competitor Analysis
                        </span>
                    </h1>
                    <p className="text-sm text-secondary-text mb-6">
                        Add competitors to start benchmarking growth, engagement, and audience quality.
                    </p>
                    <button
                        type="button"
                        onClick={() => setShowAddDialog(true)}
                        className="inline-flex h-9 items-center gap-2 rounded-full bg-red px-4 text-sm font-medium text-white hover:bg-dark-red"
                    >
                        <PlusIcon className="size-4" />
                        <span>Add competitors</span>
                    </button>
                </div>
                <AddCompetitorDialog
                    open={showAddDialog}
                    onOpenChange={setShowAddDialog}
                    watchlistShortId={null}
                />
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-56px)] max-w-6xl mx-auto sm:px-4 lg:px-4 py-4">
            <div>
                {/* Title and Subtitle */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-primary-text mb-2">
                        <span className="flex items-center gap-2.5">
                            <PageHeaderIconChip iconSrc="/icons/binoculars-fill.svg" />
                            Competitor Analysis
                        </span>
                    </h1>
                    <p className="text-sm text-secondary-text">
                        Analyzing {competitorCount} competitor
                        {competitorCount !== 1 ? "s" : ""}
                    </p>
                </div>

                {/* Tab Navigation - Sticky */}
                <div className="sticky top-[var(--app-sticky-top)] border-b border-subtle-border mb-2 z-10 pt-4">
                    <div className="flex justify-start items-center">
                        <nav className="-mb-px flex space-x-8">
                            <button
                                onClick={() => handleTabClick("watchlist")}
                                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === "watchlist"
                                    ? "border-red text-primary-text"
                                    : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                                    }`}
                            >
                                Competitors Info
                            </button>
                            <button
                                onClick={() => handleTabClick("stream")}
                                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === "stream"
                                    ? "border-red text-primary-text"
                                    : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                                    }`}
                            >
                                Stream
                            </button>
                            <button
                                onClick={() => handleTabClick("common-followers")}
                                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === "common-followers"
                                    ? "border-red text-primary-text"
                                    : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                                    }`}
                            >
                                Common Followers
                            </button>
                            <button
                                onClick={() => handleTabClick("pre-tge")}
                                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === "pre-tge"
                                    ? "border-red text-primary-text"
                                    : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                                    }`}
                            >
                                Pre-TGE
                            </button>
                            <button
                                onClick={() => handleTabClick("fans")}
                                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === "fans"
                                    ? "border-red text-primary-text"
                                    : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                                    }`}
                            >
                                Top Mentions
                            </button>
                        </nav>
                    </div>
                </div>

                {/* Tab Content */}
                {activeTab === "watchlist" && <CompetitorsPerformance watchlistShortId={watchlistShortId} />}
                {activeTab === "stream" && <StreamTable watchlistShortId={watchlistShortId} />}
                {activeTab === "common-followers" && (
                    <CommonAudience
                        watchlistShortId={watchlistShortId}
                        competitorImageMap={competitorImageMap}
                        viewerHandle={user?.x_handle || undefined}
                    />
                )}
                {activeTab === "pre-tge" && (
                    <PreTGETable watchlistShortId={watchlistShortId} />
                )}
                {activeTab === "fans" && (
                    <FansTable watchlistShortId={watchlistShortId} competitorImageMap={competitorImageMap} />
                )}
            </div>
        </div>
    );
}
