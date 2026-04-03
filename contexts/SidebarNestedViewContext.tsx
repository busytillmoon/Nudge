"use client";

import { createContext, useContext, useState, ReactNode } from "react";

export type NestedViewType = "copilot" | "data-room" | "saved-by-you" | "dopamyn-studio" | "competitors" | null;

interface SidebarNestedViewContextType {
    activeNestedView: NestedViewType;
    setActiveNestedView: (view: NestedViewType) => void;
    openNestedView: (view: Exclude<NestedViewType, null>) => void;
    closeNestedView: () => void;
}

const SidebarNestedViewContext = createContext<
    SidebarNestedViewContextType | undefined
>(undefined);

export function SidebarNestedViewProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const [activeNestedView, setActiveNestedView] = useState<NestedViewType>(null);

    const openNestedView = (view: Exclude<NestedViewType, null>) => {
        setActiveNestedView(view);
    };

    const closeNestedView = () => {
        setActiveNestedView(null);
    };

    return (
        <SidebarNestedViewContext.Provider
            value={{
                activeNestedView,
                setActiveNestedView,
                openNestedView,
                closeNestedView,
            }}
        >
            {children}
        </SidebarNestedViewContext.Provider>
    );
}

export function useSidebarNestedView() {
    const context = useContext(SidebarNestedViewContext);
    if (context === undefined) {
        throw new Error(
            "useSidebarNestedView must be used within a SidebarNestedViewProvider"
        );
    }
    return context;
}

