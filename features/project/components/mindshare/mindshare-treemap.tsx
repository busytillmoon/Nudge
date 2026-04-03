"use client";

import { useState, useEffect, useRef } from "react";
import { MindshareVisualization } from "@/features/project/components/mindshare-visualization";
import { MindshareData } from "../../types";

interface MindshareTreemapProps {
  data: MindshareData;
  projectName: string;
  projectHandle: string;
}

export function MindshareTreemap({
  data,
  projectName,
  projectHandle,
}: MindshareTreemapProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<"1d" | "7d" | "30d">(data.period);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Transform data to match MindshareVisualization format
  const transformedData = data.data.map((item) => ({
    author_handle: item.author_handle,
    author_buzz: item.author_buzz,
    mindshare_percent: item.mindshare_percent,
    user_info: {
      ...item.user_info,
      followings_count: item.user_info.followings_count || 0,
      smart_followers_count: item.user_info.smart_followers_count || 0,
    },
    profile_image_url: item.user_info.profile_image_url,
    twitter_name: item.user_info.name,
    followers_count: item.user_info.followers_count,
    followings_count: item.user_info.followings_count || 0,
    smart_followers_count: item.user_info.smart_followers_count || 0,
    engagement_score: item.user_info.engagement_score,
  }));

  // Hide Voronoi button after component mounts
  useEffect(() => {
    const hideVoronoiButton = () => {
      if (!wrapperRef.current) return;
      
      // Find all buttons and hide the one that says "Voronoi"
      const buttons = wrapperRef.current.querySelectorAll('button');
      buttons.forEach((button) => {
        if (button.textContent?.trim() === 'Voronoi') {
          button.style.display = 'none';
        }
      });
    };

    // Try immediately and also after a short delay to ensure DOM is ready
    hideVoronoiButton();
    const timeout = setTimeout(hideVoronoiButton, 100);
    
    // Also use MutationObserver to catch dynamically added buttons
    const observer = new MutationObserver(hideVoronoiButton);
    if (wrapperRef.current) {
      observer.observe(wrapperRef.current, {
        childList: true,
        subtree: true,
      });
    }

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="space-y-4" ref={wrapperRef}>
      <MindshareVisualization
        data={transformedData}
        selectedTimePeriod={selectedPeriod}
        onTimePeriodChange={(period) => setSelectedPeriod(period as "1d" | "7d" | "30d")}
        loading={loading}
        setLoading={setLoading}
        projectName={projectName}
        projectHandle={projectHandle}
      />
    </div>
  );
}

