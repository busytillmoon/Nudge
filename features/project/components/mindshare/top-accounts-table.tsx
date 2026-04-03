"use client";

import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { TopAccount } from "../../types";
import { ArrowUpDown, ArrowUp, ArrowDown } from "@/components/icons";
import { formatNumber } from "@/lib/utils";
import Image from "next/image";

interface TopAccountsTableProps {
  accounts: TopAccount[];
}

type SortField = "rank" | "posts_count" | "engagement_score" | "mindshare_percent";
type SortDirection = "asc" | "desc";

export function TopAccountsTable({ accounts }: TopAccountsTableProps) {
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const sortedAccounts = useMemo(() => {
    const sorted = [...accounts].sort((a, b) => {
      let aValue: number;
      let bValue: number;

      switch (sortField) {
        case "rank":
          aValue = a.rank;
          bValue = b.rank;
          break;
        case "posts_count":
          aValue = a.posts_count;
          bValue = b.posts_count;
          break;
        case "engagement_score":
          aValue = a.engagement_score;
          bValue = b.engagement_score;
          break;
        case "mindshare_percent":
          aValue = a.mindshare_percent;
          bValue = b.mindshare_percent;
          break;
        default:
          return 0;
      }

      if (sortDirection === "asc") {
        return aValue - bValue;
      } else {
        return bValue - aValue;
      }
    });

    return sorted;
  }, [accounts, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4 text-tertiary-text" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="w-4 h-4 text-primary-text" />
    ) : (
      <ArrowDown className="w-4 h-4 text-primary-text" />
    );
  };

  return (
    <Card className="bg-secondary-bg border-neutral-border">
      <div className="p-4">
        <h3 className="text-lg font-semibold text-primary-text mb-4">
          Top Accounts
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">
                  <button
                    onClick={() => handleSort("rank")}
                    className="flex items-center gap-2 hover:text-primary-text transition-colors"
                  >
                    Rank
                    <SortIcon field="rank" />
                  </button>
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">
                  Account
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-secondary-text">
                  <button
                    onClick={() => handleSort("posts_count")}
                    className="flex items-center gap-2 ml-auto hover:text-primary-text transition-colors"
                  >
                    Posts
                    <SortIcon field="posts_count" />
                  </button>
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-secondary-text">
                  <button
                    onClick={() => handleSort("engagement_score")}
                    className="flex items-center gap-2 ml-auto hover:text-primary-text transition-colors"
                  >
                    Engagement
                    <SortIcon field="engagement_score" />
                  </button>
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-secondary-text">
                  <button
                    onClick={() => handleSort("mindshare_percent")}
                    className="flex items-center gap-2 ml-auto hover:text-primary-text transition-colors"
                  >
                    Mindshare %
                    <SortIcon field="mindshare_percent" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedAccounts.map((account, index) => (
                <tr
                  key={account.handle}
                  className="border-b border-neutral-border hover:bg-tertiary-bg/50 transition-colors animate-scale-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <td className="py-3 px-4 text-sm text-primary-text font-medium">
                    #{account.rank}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden bg-secondary-bg">
                        <Image
                          src={account.profile_image_url}
                          alt={account.name}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-primary-text">
                          {account.name}
                        </div>
                        <div className="text-xs text-secondary-text">
                          @{account.handle}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right text-sm text-primary-text">
                    {formatNumber(account.posts_count)}
                  </td>
                  <td className="py-3 px-4 text-right text-sm text-primary-text">
                    {account.engagement_score.toFixed(1)}
                  </td>
                  <td className="py-3 px-4 text-right text-sm text-primary-text font-medium">
                    {account.mindshare_percent.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}

