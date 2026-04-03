"use client";

import { createContext, useContext, useState, ReactNode } from "react";

export type BreadcrumbSegment = {
  label: string;
  href?: string;
  /** Nested options for dropdown (e.g. Folders, Lists for Saved by You) */
  children?: { label: string; href: string }[];
};

interface HeaderContextType {
  headerContent: ReactNode;
  setHeaderContent: (content: ReactNode) => void;
  /** Override the last breadcrumb label (e.g. "Audience" → "avg" for audience list name) */
  breadcrumbLabelOverride: string | null;
  setBreadcrumbLabelOverride: (label: string | null) => void;
  /** Replace entire breadcrumb trail (e.g. for audience page: Saved by You > list name only) */
  breadcrumbOverride: BreadcrumbSegment[] | null;
  setBreadcrumbOverride: (segments: BreadcrumbSegment[] | null) => void;
}

const HeaderContext = createContext<HeaderContextType | undefined>(undefined);

export function HeaderProvider({ children }: { children: React.ReactNode }) {
  const [headerContent, setHeaderContent] = useState<ReactNode>(null);
  const [breadcrumbLabelOverride, setBreadcrumbLabelOverride] = useState<string | null>(null);
  const [breadcrumbOverride, setBreadcrumbOverride] = useState<BreadcrumbSegment[] | null>(null);

  return (
    <HeaderContext.Provider
      value={{
        headerContent,
        setHeaderContent,
        breadcrumbLabelOverride,
        setBreadcrumbLabelOverride,
        breadcrumbOverride,
        setBreadcrumbOverride,
      }}
    >
      {children}
    </HeaderContext.Provider>
  );
}

export function useHeader() {
  const context = useContext(HeaderContext);
  if (context === undefined) {
    throw new Error("useHeader must be used within a HeaderProvider");
  }
  return context;
}
