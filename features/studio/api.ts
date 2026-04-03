import {
  infiniteQueryOptions,
  useInfiniteQuery,
} from "@tanstack/react-query";
import type {
  ProjectWithStats,
  BrandListResponse,
  CreatorWithStats,
  CreatorListResponse,
} from "./types";

const BRANDS_PAGE_SIZE = 10;
const CREATORS_PAGE_SIZE = 10;

export async function getBrands(params?: {
  page?: number;
  per_page?: number;
  search?: string;
  sort_by?: string;
  sort_order?: string;
}): Promise<BrandListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page != null) searchParams.set("page", String(params.page));
  if (params?.per_page != null)
    searchParams.set("per_page", String(params.per_page));
  if (params?.search) searchParams.set("search", params.search);
  if (params?.sort_by) searchParams.set("sort_by", params.sort_by);
  if (params?.sort_order) searchParams.set("sort_order", params.sort_order);

  const q = searchParams.toString();
  const res = await fetch(`/api/brands/list${q ? `?${q}` : ""}`);
  if (!res.ok) throw new Error("Failed to fetch brands");
  return res.json();
}

export async function getBrandByHandle(
  handle: string
): Promise<ProjectWithStats | null> {
  const res = await fetch(
    `/api/brands/${encodeURIComponent(handle)}`
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch brand");
  return res.json();
}

export async function getCreators(params?: {
  page?: number;
  per_page?: number;
  search?: string;
  sort_by?: string;
  sort_order?: string;
}): Promise<CreatorListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page != null) searchParams.set("page", String(params.page));
  if (params?.per_page != null)
    searchParams.set("per_page", String(params.per_page));
  if (params?.search) searchParams.set("search", params.search);
  if (params?.sort_by) searchParams.set("sort_by", params.sort_by);
  if (params?.sort_order) searchParams.set("sort_order", params.sort_order);

  const q = searchParams.toString();
  const res = await fetch(`/api/creators/list${q ? `?${q}` : ""}`);
  if (!res.ok) throw new Error("Failed to fetch creators");
  return res.json();
}

export async function getCreatorByHandle(
  handle: string
): Promise<CreatorWithStats | null> {
  const res = await fetch(
    `/api/creators/${encodeURIComponent(handle)}`
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch creator");
  return res.json();
}

export function brandsInfiniteOpts(opts: {
  searchParam?: string | null;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}) {
  const {
    searchParam = null,
    limit = BRANDS_PAGE_SIZE,
    sortBy = "total_campaigns",
    sortOrder = "desc",
  } = opts;
  return infiniteQueryOptions({
    queryKey: ["studio", "brands", searchParam, sortBy, sortOrder],
    queryFn: async ({ pageParam }) => {
      const res = await getBrands({
        page: pageParam as number,
        per_page: limit,
        search: searchParam || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      return {
        projects: res.brands,
        has_next: res.has_next,
        total_count: res.total_count,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, _, lastPageParam) =>
      lastPage.has_next ? (lastPageParam as number) + 1 : undefined,
  });
}

export function useBrandsInfiniteQuery(opts: {
  searchParam?: string | null;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}) {
  return useInfiniteQuery(brandsInfiniteOpts(opts));
}

export function creatorsInfiniteOpts(opts: {
  searchParam?: string | null;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}) {
  const {
    searchParam = null,
    limit = CREATORS_PAGE_SIZE,
    sortBy = "total_campaigns_participated",
    sortOrder = "desc",
  } = opts;
  return infiniteQueryOptions({
    queryKey: ["studio", "creators", searchParam, sortBy, sortOrder],
    queryFn: async ({ pageParam }) => {
      const res = await getCreators({
        page: pageParam as number,
        per_page: limit,
        search: searchParam || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      return {
        creators: res.creators,
        has_next: res.has_next,
        total_count: res.total_count,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, _, lastPageParam) =>
      lastPage.has_next ? (lastPageParam as number) + 1 : undefined,
  });
}

export function useCreatorsInfiniteQuery(opts: {
  searchParam?: string | null;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}) {
  return useInfiniteQuery(creatorsInfiniteOpts(opts));
}
