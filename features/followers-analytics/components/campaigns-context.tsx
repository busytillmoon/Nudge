"use client";
import { createContext, ReactNode, useContext, useState } from "react";
import { useQueryState } from "nuqs";

type TCampaignsContext = {
  sort: string;
  setSort: (sort: string) => void;
  filter: string;
  setFilter: (filter: string) => void;
  searchText: string;
  setSearchText: (searchText: string) => void;
};
const CampaignsCtx = createContext<TCampaignsContext | undefined>(undefined);

const CampaignsProvider = ({ children }: { children: ReactNode }) => {
  const [sort, setSort] = useQueryState("sort", {
    defaultValue: "launched_desc",
  });
  const [filter, setFilter] = useQueryState("filter", {
    defaultValue: "all",
  });
  const [searchText, setSearchText] = useState("");

  return (
    <CampaignsCtx.Provider
      value={{
        sort,
        setSort,
        filter,
        setFilter,
        searchText,
        setSearchText,
      }}
    >
      {children}
    </CampaignsCtx.Provider>
  );
};

const useCampaignsCtx = () => {
  const ctx = useContext(CampaignsCtx);
  if (ctx === undefined) {
    throw new Error("useCtx must be used within a Provider");
  }
  return ctx;
};

export { CampaignsCtx, CampaignsProvider, useCampaignsCtx };
