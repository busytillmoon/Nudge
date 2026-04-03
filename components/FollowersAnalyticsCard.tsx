// components/FollowerAnalyticsCard.tsx
import { ArrowUp, Bookmark, MoreVertical, Zap } from "@/components/icons";
import { getCountryFlagEmoji } from "@/features/events/countryFlag";
import React from "react";

// 🌐 Helper component for the geographical breakdown bar
interface GeoBarProps {
    region: string;
    percentage: number;
    color: string;
}

const GeoBar: React.FC<GeoBarProps> = ({ region, percentage, color }) => (
    <div className="flex flex-col items-start gap-1">
        <span className="text-secondary-text text-xs uppercase">{region}</span>
        <div className="flex items-center gap-2 w-full">
            <span className="text-primary-text text-sm font-semibold">
                {percentage}%
            </span>
            <div className="flex-grow h-2 rounded-full" style={{ background: color }}>
                <div
                    className="h-full rounded-full bg-red-500" // Use a consistent highlight color
                    style={{ width: `${percentage}%`, backgroundColor: color }}
                />
            </div>
            {/* Placeholder for small flag/icon in the image */}
            <div className="text-xs">🌍</div>
        </div>
    </div>
);

// Country to region mapping
const COUNTRY_TO_REGION: Record<string, "north_america" | "emea" | "asia"> = {
    // North America
    "United States": "north_america",
    "Canada": "north_america",
    "Mexico": "north_america",
    "Honduras": "north_america",
    "Guatemala": "north_america",
    "Costa Rica": "north_america",
    "Panama": "north_america",
    "El Salvador": "north_america",
    "Nicaragua": "north_america",
    "Belize": "north_america",
    "Jamaica": "north_america",
    "Cuba": "north_america",
    "Haiti": "north_america",
    "Dominican Republic": "north_america",
    "Puerto Rico": "north_america",
    "Trinidad and Tobago": "north_america",
    "Bahamas": "north_america",
    "Barbados": "north_america",
    
    // EMEA (Europe, Middle East, Africa)
    "United Kingdom": "emea",
    "Germany": "emea",
    "France": "emea",
    "Italy": "emea",
    "Spain": "emea",
    "Netherlands": "emea",
    "Belgium": "emea",
    "Switzerland": "emea",
    "Austria": "emea",
    "Sweden": "emea",
    "Norway": "emea",
    "Denmark": "emea",
    "Finland": "emea",
    "Poland": "emea",
    "Ireland": "emea",
    "Portugal": "emea",
    "Greece": "emea",
    "Russia": "emea",
    "Turkey": "emea",
    "Israel": "emea",
    "United Arab Emirates": "emea",
    "Saudi Arabia": "emea",
    "South Africa": "emea",
    "Nigeria": "emea",
    "Egypt": "emea",
    "Kenya": "emea",
    "Ghana": "emea",
    "Morocco": "emea",
    "Algeria": "emea",
    "Tunisia": "emea",
    "Ethiopia": "emea",
    
    // Asia
    "India": "asia",
    "China": "asia",
    "Japan": "asia",
    "South Korea": "asia",
    "Singapore": "asia",
    "Malaysia": "asia",
    "Thailand": "asia",
    "Indonesia": "asia",
    "Philippines": "asia",
    "Vietnam": "asia",
    "Taiwan": "asia",
    "Hong Kong": "asia",
    "Bangladesh": "asia",
    "Pakistan": "asia",
    "Sri Lanka": "asia",
    "Myanmar": "asia",
    "Cambodia": "asia",
    "Laos": "asia",
    "Nepal": "asia",
    "Bhutan": "asia",
    "Maldives": "asia",
    "Brunei": "asia",
    "Mongolia": "asia",
    "Kazakhstan": "asia",
    "Uzbekistan": "asia",
    "Kyrgyzstan": "asia",
    "Tajikistan": "asia",
    "Turkmenistan": "asia",
    "Afghanistan": "asia",
    "Iran": "asia",
    "Iraq": "asia",
    "Jordan": "asia",
    "Lebanon": "asia",
    "Syria": "asia",
    "Yemen": "asia",
    "Oman": "asia",
    "Kuwait": "asia",
    "Qatar": "asia",
    "Bahrain": "asia",
};

// Convert country-level breakdown to regional percentages
const convertCountryDataToRegions = (
    countryData: Record<string, number> | null
): { north_america: number; emea: number; asia: number } | null => {
    if (!countryData || typeof countryData !== "object") return null;

    let total = 0;
    const regionCounts = {
        north_america: 0,
        emea: 0,
        asia: 0,
    };

    // Count by region
    Object.entries(countryData).forEach(([country, count]) => {
        const region = COUNTRY_TO_REGION[country] || "asia"; // Default to Asia if unknown
        regionCounts[region] += count;
        total += count;
    });

    if (total === 0) return null;

    // Convert to percentages
    return {
        north_america: Math.round((regionCounts.north_america / total) * 100),
        emea: Math.round((regionCounts.emea / total) * 100),
        asia: Math.round((regionCounts.asia / total) * 100),
    };
};

// ------------------------------------------------------------
// 📊 Main Card Component Props
// ------------------------------------------------------------

// Support both old format (regional percentages) and new format (country-level data)
type GeographicalBreakdown = 
    | { north_america: number; emea: number; asia: number }
    | Record<string, number>  // Country-level data: { "India": 5, "United Kingdom": 3 }
    | null;

interface FollowerAnalyticsCardProps {
    title: string;
    total: number | string;
    categoryRanking: string;
    geographicalBreakdown: GeographicalBreakdown | null;
    // Top regions from API - dynamic top regions with counts
    // Format: { "Europe": 765, "East Asia & Pacific": 692, "North America": 438 }
    topRegions?: Record<string, number> | null;
    icon: React.ReactNode;
    // Campaign recommendation based on analysis
    recommendation?: string;
    // Optional: Campaign type for generating recommendations
    campaignType?: "verified_followers" | "follow" | "tweet" | "regional" | "kol" | "smart" | "trader";
    // Optional: Percentage of potential users (traders, yappers, etc.) in this category
    potentialUsersPercentage?: number;
}

export const FollowerAnalyticsCard: React.FC<
    FollowerAnalyticsCardProps
> = ({
    title,
    total,
    categoryRanking,
    geographicalBreakdown,
    topRegions,
    icon,
    recommendation,
    campaignType,
    potentialUsersPercentage,
}) => {
        // Utility function to format numbers with commas
        const formatTotal = (value: number | string): string => {
            if (typeof value === "number") {
                return value.toLocaleString();
            }
            return value || "-";
        };

        // Convert geographical breakdown to regional format
        const getRegionalData = (): { north_america: number; emea: number; asia: number } | null => {
            if (!geographicalBreakdown) return null;

            // Check if it's already in regional format (has north_america, emea, asia keys)
            if (
                "north_america" in geographicalBreakdown ||
                "emea" in geographicalBreakdown ||
                "asia" in geographicalBreakdown
            ) {
                return geographicalBreakdown as { north_america: number; emea: number; asia: number };
            }

            // Otherwise, it's country-level data - convert it
            return convertCountryDataToRegions(geographicalBreakdown as Record<string, number>);
        };

        const regionalData = getRegionalData();
        
        // Get country-level data for flags display
        const getCountryData = (): Record<string, number> | null => {
            if (!geographicalBreakdown) return null;
            // If it's country-level data, return it
            if (
                !("north_america" in geographicalBreakdown) &&
                !("emea" in geographicalBreakdown) &&
                !("asia" in geographicalBreakdown)
            ) {
                return geographicalBreakdown as Record<string, number>;
            }
            return null;
        };

        const countryData = getCountryData();
        
        // Group countries by region for display
        const getCountriesByRegion = () => {
            if (!countryData) return null;
            const regions: Record<string, { countries: string[]; total: number }> = {
                north_america: { countries: [], total: 0 },
                emea: { countries: [], total: 0 },
                asia: { countries: [], total: 0 },
            };
            
            Object.entries(countryData).forEach(([country, count]) => {
                const region = COUNTRY_TO_REGION[country] || "asia";
                regions[region].countries.push(country);
                regions[region].total += count;
            });
            
            return regions;
        };

        const countriesByRegion = getCountriesByRegion();
        const totalCount = countryData ? Object.values(countryData).reduce((a, b) => a + b, 0) : 0;
        
        // Color palette for dynamic regions
        const regionColors = [
            "#9333EA", // Purple
            "#FBBF24", // Yellow
            "#F97316", // Orange
            "#3B82F6", // Blue
            "#10B981", // Green
            "#EC4899", // Pink
        ];

        // Generate geoData from topRegions (API's top_countries) if available
        // Otherwise fall back to the old hardcoded regional breakdown
        const geoData = (() => {
            // Use topRegions from API if available (preferred)
            if (topRegions && Object.keys(topRegions).length > 0) {
                const totalFromRegions = Object.values(topRegions).reduce((sum, count) => sum + count, 0);
                
                // Sort by count descending and take top 3
                const sortedRegions = Object.entries(topRegions)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3);
                
                return sortedRegions.map(([region, count], index) => ({
                    region,
                    percentage: totalFromRegions > 0 ? Math.round((count / totalFromRegions) * 100) : 0,
                    color: regionColors[index % regionColors.length],
                    countries: [], // Countries are not available in topRegions
                    count,
                })).filter((geo) => geo.percentage > 0);
            }
            
            // Fall back to old hardcoded regional breakdown
            if (regionalData) {
                return [
                    {
                        region: "North America",
                        percentage: regionalData.north_america || 0,
                        color: "#9333EA", // Purple
                        countries: countriesByRegion?.north_america.countries || [],
                        count: countriesByRegion?.north_america.total || 0,
                    },
                    {
                        region: "EMEA",
                        percentage: regionalData.emea || 0,
                        color: "#FBBF24", // Yellow
                        countries: countriesByRegion?.emea.countries || [],
                        count: countriesByRegion?.emea.total || 0,
                    },
                    {
                        region: "Asia",
                        percentage: regionalData.asia || 0,
                        color: "#F97316", // Orange
                        countries: countriesByRegion?.asia.countries || [],
                        count: countriesByRegion?.asia.total || 0,
                    },
                ].filter((geo) => geo.percentage > 0);
            }
            
            return [];
        })();

        // Get the top region name from geoData or topRegions
        const getTopRegionName = (): string => {
            // First try to get from geoData (which is already sorted)
            if (geoData.length > 0) {
                return geoData[0].region;
            }
            // Fall back to topRegions if available
            if (topRegions && Object.keys(topRegions).length > 0) {
                const sorted = Object.entries(topRegions).sort(([, a], [, b]) => b - a);
                return sorted[0][0];
            }
            // Fall back to old regional data
            if (regionalData) {
                if (regionalData.asia > regionalData.north_america && regionalData.asia > regionalData.emea) {
                    return "Asia";
                }
                if (regionalData.emea > regionalData.north_america) {
                    return "EMEA";
                }
                return "North America";
            }
            return "your top region";
        };

        // Generate campaign recommendation based on card type and data
        const getCampaignRecommendation = (): string => {
            if (recommendation) return recommendation;
            
            const totalNum = typeof total === "number" ? total : parseInt(String(total)) || 0;
            const topRegionName = getTopRegionName();
            
            // Generate recommendations based on card type
            switch (campaignType) {
                case "verified_followers":
                    if (totalNum > 0) {
                        return `Run a **Verified Followers Campaign** to engage with your ${totalNum.toLocaleString()} verified followers and leverage their credibility to amplify your reach.`;
                    }
                    return "Run a **Verified Followers Campaign** to identify and engage with verified accounts in your follower base.";
                
                case "kol":
                    if (totalNum > 0) {
                        return `Launch a **KOL Engagement Campaign** targeting your ${totalNum.toLocaleString()} key opinion leaders to drive higher engagement and mentions.`;
                    }
                    return "Launch a **KOL Engagement Campaign** to identify and engage with key opinion leaders in your community.";
                
                case "smart":
                    if (totalNum > 0) {
                        return `Create a **Smart Follower Campaign** to reward your ${totalNum.toLocaleString()} high-engagement followers with incentives for quality replies and threads.`;
                    }
                    return "Create a **Smart Follower Campaign** to identify and reward your most engaged followers.";
                
                case "trader":
                    if (totalNum > 0) {
                        return `Run a **Trader Engagement Campaign** to connect with your ${totalNum.toLocaleString()} trader followers through market analysis and trading content.`;
                    }
                    return "Run a **Trader Engagement Campaign** to identify traders in your follower base and create targeted content.";
                
                case "regional":
                    if (geoData.length > 0 || topRegions || regionalData) {
                        return `Launch a **Regional Activation Campaign** targeting ${topRegionName} to convert passive followers into active engagers.`;
                    }
                    return "Run a **Regional Activation Campaign** to boost engagement in your fastest-growing region.";
                
                case "follow":
                    return "Run a **Follow Campaign** to grow your follower base by incentivizing new follows.";
                
                case "tweet":
                    return "Launch a **Tweet-Based Campaign** to increase engagement through incentivized tweets, replies, and retweets.";
                
                default:
                    // Default recommendation for total followers
                    if (geoData.length > 0) {
                        return `Run a **Regional Activation Campaign** targeting ${topRegionName} to convert passive followers into active engagers.`;
                    }
                    return "Run a **Follow Campaign** to grow your follower base and increase engagement.";
            }
        };

        const getCountryFlag = (country: string): string => {
            return getCountryFlagEmoji(country) ?? "🌍";
        };

        // Generate campaign recommendation after all data is processed
        const campaignRecommendation = getCampaignRecommendation();

        return (
            <div className="bg-secondary-bg p-4 rounded-lg border border-subtle-border shadow-sm mb-6">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-subtle-border mb-3">
                    <div className="flex items-center gap-2">
                        {icon}
                        <h3 className="text-primary-text font-semibold text-xs uppercase tracking-wide">
                            {title}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <button className="text-tertiary-text hover:text-primary-text transition-colors">
                            <Bookmark className="w-4 h-4" />
                        </button>
                        <button className="text-tertiary-text hover:text-primary-text transition-colors">
                            <MoreVertical className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Main Content - Single Row Layout matching Figma */}
                <div className="flex items-center gap-6">
                    {/* 1. Total Count and Ranking - Left */}
                    <div className="flex items-baseline gap-2 flex-shrink-0">
                        <p className="text-2xl font-bold text-primary-text leading-none">
                            {formatTotal(total)}
                        </p>
                        <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1 text-2xs font-medium" style={{ color: '#db4446' }}>
                                <span className="whitespace-nowrap truncate max-w-[120px]">{categoryRanking}</span>
                                <ArrowUp className="w-2.5 h-2.5" />
                            </div>
                        </div>
                    </div>

                    {/* 2. Potential Users Percentage or Geographical Breakdown - Center */}
                    {potentialUsersPercentage !== undefined && potentialUsersPercentage > 0 ? (
                        <div className="flex flex-col gap-1.5 flex-1 min-w-0 items-center justify-center">
                            {/* Potential Users Percentage Display */}
                            <div className="flex items-center gap-2">
                                <span className="text-primary-text text-sm font-semibold whitespace-nowrap">
                                    Potential Users
                                </span>
                                <span className="text-primary-text text-sm font-bold">
                                    {potentialUsersPercentage.toFixed(1)}%
                                </span>
                            </div>
                            {/* Progress bar for potential users */}
                            <div className="w-full max-w-xs h-1.5 bg-tertiary-bg rounded-full overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                        width: `${Math.min(potentialUsersPercentage, 100)}%`,
                                        backgroundColor: '#db4446',
                                    }}
                                    title={`Potential Users: ${potentialUsersPercentage.toFixed(1)}%`}
                                />
                            </div>
                        </div>
                    ) : geoData.length > 0 ? (
                        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                            {/* Region labels above the bar */}
                            <div className="flex items-center gap-3 flex-wrap">
                                {geoData.map((geo, index) => (
                                    <div key={index} className="flex items-center gap-1.5 flex-shrink-0">
                                        <span className="text-primary-text text-xs font-semibold whitespace-nowrap">
                                            {geo.region}
                                        </span>
                                        <span className="text-primary-text text-xs font-bold">
                                            {geo.percentage}%
                                        </span>
                                        {/* Country flags */}
                                        {geo.countries.length > 0 && (
                                            <div className="flex items-center gap-0.5">
                                                {geo.countries.slice(0, 3).map((country, idx) => (
                                                    <span key={idx} className="text-sm" title={country}>
                                                        {getCountryFlag(country)}
                                                    </span>
                                                ))}
                                                {geo.countries.length > 3 && (
                                                    <span className="text-2xs text-tertiary-text">
                                                        +{geo.countries.length - 3}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                            {/* Single continuous progress bar spanning entire width */}
                            <div className="w-full h-1.5 bg-tertiary-bg rounded-full overflow-hidden flex">
                                {geoData.map((geo, index) => (
                                    <div
                                        key={index}
                                        className="h-full transition-all"
                                        style={{
                                            width: `${geo.percentage}%`,
                                            backgroundColor: geo.color,
                                        }}
                                        title={`${geo.region}: ${geo.percentage}%`}
                                    />
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="text-tertiary-text text-2xs flex-shrink-0">
                            Geographical breakdown data not available. Analysis in progress...
                        </div>
                    )}

                    {/* 3. Campaign Recommendation - Right */}
                    <div className="flex items-start gap-1.5 ml-auto flex-shrink-0 border-l border-subtle-border pl-3 min-w-0 max-w-[280px]">
                        <Zap className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: '#db4446' }} />
                        <div className="flex flex-col gap-0.5 min-w-0">
                            <p className="text-secondary-text text-2xs leading-tight line-clamp-2">
                                {campaignRecommendation.split('**').map((part, idx) => 
                                    idx % 2 === 1 ? (
                                        <strong key={idx} style={{ color: '#db4446' }}>{part}</strong>
                                    ) : (
                                        <span key={idx}>{part}</span>
                                    )
                                )}
                            </p>
                            <a
                                href="#"
                                className="inline-flex items-center text-2xs font-medium hover:opacity-80 transition-opacity whitespace-nowrap"
                                style={{ color: '#db4446' }}
                            >
                                Take recommended action
                                <ArrowUp className="w-2.5 h-2.5 ml-0.5 transform -rotate-45" />
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        );
    };