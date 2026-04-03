"use client";

import { useMemo, useState, useCallback } from "react";
import { createColumnHelper } from "@/features/table/utils";
import type {
  DirectoryFilterParams,
  DirectoryProfile,
  DirectorySortKey,
} from "../types";
import { useDirectoryProfiles } from "../api";
import { isDirectoryAuthError } from "../api/auth";
import { transformDirectoryProfiles } from "../dto";
import type { CommonFollowersFilters } from "@/features/competitors/api";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import {
  countActiveCommonFollowersFilters,
  sanitizeCommonFollowersFilters,
  type CommonFollowersQueryFieldId,
} from "@/features/competitors/common-followers-filters";
import CommonFollowersFilterPills, {
  type FilterPickerSection,
} from "@/features/competitors/components/CommonFollowersFilterPills";
import type { SortOption } from "@/components/account-table";
import {
  AccountTable,
  AccountTableToolbar,
  EntityTagIcons,
  FollowersCell,
  SmartFollowersCell,
} from "@/components/account-table";
import { PageHeader } from "@/components/ui/page-header";
import {
  PageBody,
  PageSection,
  PageTableArea,
  PageViewport,
} from "@/components/ui/page-shell";
import { Building2, UserRoundIcon } from "@/components/icons";

type CompanyDirectoryRow = DirectoryProfile & {
  normalizedCompany: string;
};

const columnBuilder = createColumnHelper<CompanyDirectoryRow>();

const COMPANY_TABLE_WIDTHS: Record<string, string> = {
  company: "minmax(220px, 1.08fr)",
  person: "minmax(300px, 1.55fr)",
  role: "minmax(240px, 1.2fr)",
  followers: "minmax(110px, 0.58fr)",
  smartFollowers: "minmax(112px, 0.58fr)",
};

const SORT_OPTIONS: SortOption[] = [
  {
    value: "top_scorers",
    label: "Top scorers",
    selectedLabel: "Top scorers",
    columnId: "score",
    desc: true,
  },
  {
    value: "most_followed",
    label: "Most followed",
    selectedLabel: "Most followed",
    columnId: "followers",
    desc: true,
  },
  {
    value: "top_accounts",
    label: "Top accounts",
    selectedLabel: "Top accounts",
    columnId: "smartFollowers",
    desc: true,
  },
];

const DEFAULT_VISIBLE_FIELD_IDS: CommonFollowersQueryFieldId[] = [
  "company",
  "role",
  "followers",
  "narrative",
];

const FILTER_PICKER_SECTIONS: FilterPickerSection[] = [
  {
    id: "company",
    label: "Company",
    fieldIds: [
      "company",
      "role",
      "department",
      "project",
      "narrative",
      "tge_status",
    ],
  },
  {
    id: "audience",
    label: "Audience",
    fieldIds: ["followers", "smart_followers"],
  },
  {
    id: "profile",
    label: "Profile",
    fieldIds: ["profession", "location", "tags"],
  },
];

const DIRECTORY_FILTER_KEYS: Array<keyof DirectoryFilterParams> = [
  "profession",
  "profession_none",
  "tags",
  "tags_all",
  "tags_none",
  "followed_watchlist_authors",
  "followed_watchlist_authors_all",
  "followed_watchlist_authors_none",
  "current_role_title",
  "current_role_title_none",
  "current_company",
  "current_company_none",
  "handleSearchKey",
  "megaEventId",
  "eventId",
  "asset_class",
  "asset_class_none",
  "department",
  "department_none",
  "project",
  "project_all",
  "project_none",
  "narrative",
  "narrative_all",
  "narrative_none",
  "location",
  "location_none",
  "watchlist_authors_followed_count_gte",
  "watchlist_authors_followed_count_lte",
  "quality_score_gte",
  "quality_score_lte",
  "score_gte",
  "score_lte",
  "followers_count_gte",
  "followers_count_lte",
  "smart_followers_count_gte",
  "smart_followers_count_lte",
  "average_views_7day_gte",
  "average_views_7day_lte",
  "average_views_30day_gte",
  "average_views_30day_lte",
  "total_tweets_30day_gte",
  "total_tweets_30day_lte",
  "total_engagements_30day_gte",
  "total_engagements_30day_lte",
  "followings_count_gte",
  "followings_count_lte",
  "influencers_count_gte",
  "influencers_count_lte",
  "venture_capitals_count_gte",
  "venture_capitals_count_lte",
  "projects_count_gte",
  "projects_count_lte",
  "total_likes_30day_gte",
  "total_likes_30day_lte",
  "total_retweets_30day_gte",
  "total_retweets_30day_lte",
  "total_replies_30day_gte",
  "total_replies_30day_lte",
  "tge_status",
  "follows_handles",
  "not_follows_handles",
  "follows_author_ids",
  "not_follows_author_ids",
];

function normalizeCompany(company?: string) {
  const value = (company ?? "").trim();
  if (!value) return "";
  if (value === value.toLowerCase() || /[_-]/.test(value)) {
    return formatCommonFollowersFacetValue(value);
  }
  return value;
}

function toDirectoryFilters(
  filters: CommonFollowersFilters,
  searchTerm: string,
): DirectoryFilterParams {
  const params: DirectoryFilterParams = {
    entityType: "person",
  };

  DIRECTORY_FILTER_KEYS.forEach((key) => {
    const value = filters[key as keyof CommonFollowersFilters];
    if (typeof value === "string" && value.trim().length > 0) {
      (params as Record<string, string>)[key] = value;
    }
  });

  if (searchTerm.trim().length > 0) {
    params.handleSearchKey = searchTerm.trim();
  }

  return params;
}

function getDirectorySortKey(value: string): DirectorySortKey {
  switch (value) {
    case "most_followed":
      return "followers_count_desc";
    case "top_accounts":
      return "smart_followers_count_desc";
    case "top_scorers":
    default:
      return "quality_score_desc";
  }
}

function CompanyAvatar({ company }: { company?: string }) {
  const [imageError, setImageError] = useState(false);
  const normalizedCompany = company?.trim() ?? "";
  const handle = normalizedCompany.replace(/^@/, "").replace(/\s+/g, "");
  const iconSrc = handle
    ? `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`
    : "";

  return (
    <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-subtle-border bg-subtle-bg">
      {!imageError && iconSrc ? (
        <img
          src={iconSrc}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : normalizedCompany ? (
        <span className="flex h-full w-full items-center justify-center text-xs font-semibold text-secondary-text">
          {normalizedCompany.charAt(0).toUpperCase()}
        </span>
      ) : (
        <Building2 className="m-auto h-4 w-4 text-tertiary-text" />
      )}
    </span>
  );
}

function CompanyCell({ company }: { company?: string }) {
  const displayCompany = normalizeCompany(company);

  if (!displayCompany) {
    return <span className="text-sm text-tertiary-text">&minus;</span>;
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <CompanyAvatar company={company} />
      <span
        className="truncate text-sm font-medium text-primary-text"
        title={displayCompany}
      >
        {displayCompany}
      </span>
    </div>
  );
}

function PersonCell({ profile }: { profile: CompanyDirectoryRow }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {profile.profileImage ? (
        <img
          src={profile.profileImage}
          alt=""
          width={28}
          height={28}
          className="h-7 w-7 shrink-0 rounded-full object-cover"
        />
      ) : (
        <UserRoundIcon className="h-7 w-7 shrink-0 rounded-full bg-subtle-bg p-1 text-tertiary-text" />
      )}

      <div className="flex min-w-0 items-center gap-1.5 text-sm">
        <span className="truncate font-medium text-primary-text" title={profile.name}>
          {profile.name}
        </span>
        <span className="shrink-0 text-secondary-text">{profile.handle}</span>
        <EntityTagIcons tags={profile.tags} />
      </div>
    </div>
  );
}

function SummaryDot() {
  return <span className="mx-2 text-tertiary-text">&bull;</span>;
}

export default function DirectoryCompaniesView() {
  const [filters, setFilters] = useState<CommonFollowersFilters>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [sortKey, setSortKey] = useState<string>("top_scorers");

  const directoryFilters = useMemo(
    () => toDirectoryFilters(filters, searchTerm),
    [filters, searchTerm],
  );

  const directorySortKey = useMemo(
    () => getDirectorySortKey(sortKey),
    [sortKey],
  );

  const profilesQuery = useDirectoryProfiles(directorySortKey, directoryFilters);
  const { data, error, hasNextPage, fetchNextPage, isLoading } = profilesQuery;

  const rawProfiles = useMemo(
    () => data?.pages.flatMap((page) => page.profiles ?? []) ?? [],
    [data?.pages],
  );

  const profiles = useMemo<CompanyDirectoryRow[]>(
    () =>
      transformDirectoryProfiles(rawProfiles).map((profile) => ({
        ...profile,
        normalizedCompany: normalizeCompany(profile.currentCompany),
      })),
    [rawProfiles],
  );

  const totalCount = data?.pages?.[0]?.total_count;

  const isAtLimit = useMemo(() => {
    if (!data) return false;
    const pages = data.pages;
    const lastPage = pages[pages.length - 1];
    return profiles.length >= 150 && lastPage?.is_more_data === true;
  }, [data, profiles.length]);

  const activeFilterCount = useMemo(() => {
    const count = countActiveCommonFollowersFilters(filters);
    return searchTerm.trim() ? count + 1 : count;
  }, [filters, searchTerm]);

  const columns = useMemo(
    () =>
      columnBuilder.build([
        columnBuilder.accessorFn((row) => row.normalizedCompany, {
          id: "company",
          label: "Company",
          header: "Company",
          cell: (props) => (
            <CompanyCell company={props.row.original.currentCompany} />
          ),
        }),
        columnBuilder.accessorFn((row) => row.name, {
          id: "person",
          label: "Person",
          header: "Person",
          cell: (props) => <PersonCell profile={props.row.original} />,
        }),
        columnBuilder.accessorFn((row) => row.currentRoleTitle ?? "", {
          id: "role",
          label: "Role",
          header: "Role",
          cell: (props) => {
            const role = props.row.original.currentRoleTitle?.trim();
            return role ? (
              <span
                className="truncate text-sm font-medium text-primary-text"
                title={role}
              >
                {role}
              </span>
            ) : (
              <span className="text-sm text-tertiary-text">&minus;</span>
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.followers, {
          id: "followers",
          label: "Followers",
          header: "Followers",
          cell: (props) => <FollowersCell count={props.getValue()} />,
        }),
        columnBuilder.accessorFn((row) => row.smartFollowers, {
          id: "smartFollowers",
          label: "Smarts",
          header: "Smarts",
          cell: (props) => (
            <SmartFollowersCell
              count={props.getValue()}
              percent={props.row.original.smartFollowersPercent}
            />
          ),
        }),
      ]).columns,
    [],
  );

  const handleFiltersChange = useCallback((nextFilters: CommonFollowersFilters) => {
    setFilters(sanitizeCommonFollowersFilters(nextFilters));
  }, []);

  const headerTitle = (
    <span className="inline-flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b65c2]/10 text-[#0b65c2]">
        <Building2 className="h-5 w-5" />
      </span>
      <span>Employees of Web3 Companies</span>
    </span>
  );

  const summary = (
    <span className="inline-flex flex-wrap items-center">
      <span>{(totalCount ?? 0).toLocaleString()} accounts</span>
      <SummaryDot />
      <span>
        {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"} applied
      </span>
    </span>
  );

  const errorMessage =
    error instanceof Error
      ? isDirectoryAuthError(error)
        ? "Sign in to load live company data."
        : "Error loading company employees."
      : undefined;

  return (
    <PageViewport className="table-region-fill">
      <PageSection>
        <PageHeader
          title={headerTitle}
          description="Browse people by the companies they currently work for."
        />
      </PageSection>

      <PageBody className="gap-3">
        <PageSection>
          <AccountTableToolbar
            filterPillsRow={
              <CommonFollowersFilterPills
                filters={filters}
                onFiltersChange={handleFiltersChange}
                variant="directory"
                defaultVisibleFieldIds={DEFAULT_VISIBLE_FIELD_IDS}
                filterPickerSections={FILTER_PICKER_SECTIONS}
                showVerifiedToggle={false}
                showSmartToggle={false}
              />
            }
            tableSummary={summary}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            sortOptions={SORT_OPTIONS}
            currentSort={sortKey}
            onSortChange={setSortKey}
            className="mx-4"
          />
        </PageSection>

        <PageTableArea>
          <AccountTable
            data={profiles}
            columns={columns}
            isLoading={isLoading}
            error={errorMessage}
            hasNextPage={hasNextPage}
            fetchNextPage={() => {
              void fetchNextPage();
            }}
            defaultColumnWidths={COMPANY_TABLE_WIDTHS}
            measureInitialColumnWidths={false}
            className="mx-4"
            rowClassName="group/row"
            emptyMessage="No accounts found for the current filters."
            showLimitBanner={isAtLimit}
          />
        </PageTableArea>
      </PageBody>
    </PageViewport>
  );
}
