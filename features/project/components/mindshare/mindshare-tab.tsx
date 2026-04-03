"use client";

import { MindshareData, TopAccount, TopTweet, AmbassadorsData } from "../../types";
import { MindshareTreemap } from "./mindshare-treemap";
import { TopAccountsTable } from "./top-accounts-table";
import { TopTweetsList } from "./top-tweets-list";
import { AmbassadorsSection } from "./ambassadors-section";

interface MindshareTabProps {
  mindshare: MindshareData;
  topAccounts: TopAccount[];
  topTweets: TopTweet[];
  ambassadors: AmbassadorsData;
  projectName: string;
  projectHandle: string;
}

export function MindshareTab({
  mindshare,
  topAccounts,
  topTweets,
  ambassadors,
  projectName,
  projectHandle,
}: MindshareTabProps) {
  return (
    <div className="space-y-8">
      {/* Mindshare Treemap */}
      <MindshareTreemap
        data={mindshare}
        projectName={projectName}
        projectHandle={projectHandle}
      />

      {/* Top Accounts Table */}
      <TopAccountsTable accounts={topAccounts} />

      {/* Top Tweets List */}
      <TopTweetsList tweets={topTweets} />

      {/* Ambassadors Section */}
      <AmbassadorsSection ambassadors={ambassadors} />
    </div>
  );
}
