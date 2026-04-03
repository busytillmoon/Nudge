"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import NewHeader from "./NewHeader";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  const isOnboardingRoute = pathname.startsWith("/onboarding");
  const isSidebarHiddenRoute =
    pathname === "/" ||
    pathname === "/add-wallets" ||
    pathname.startsWith("/sso-callback") ||
    isOnboardingRoute;
  const isFullBleedRoute = pathname.startsWith("/agents");
  const isDirectoryResultsRoute =
    pathname.startsWith("/directory/all") || pathname.startsWith("/directory/companies");

  return (
    <div className="flex min-h-[var(--app-shell-height)] w-full">
      {!isSidebarHiddenRoute && <Sidebar />}
      <main
        className={
          isSidebarHiddenRoute
            ? "w-full "
            : isFullBleedRoute
              ? "relative z-0 flex h-[var(--app-shell-height)] min-w-0 flex-1 flex-col overflow-hidden md:pb-0"
              : "relative z-0 flex h-[var(--app-shell-height)] min-w-0 flex-1 flex-col overflow-y-auto md:pb-0"
        }
      >
        {!isOnboardingRoute &&
          (isFullBleedRoute ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 z-50">
              <div className="pointer-events-auto">
                <NewHeader />
              </div>
            </div>
          ) : (
            <NewHeader />
          ))}
        <div
          className={
            isSidebarHiddenRoute
              ? ""
              : isFullBleedRoute
                ? "flex min-h-0 flex-1 flex-col"
                : isDirectoryResultsRoute
                  ? "mx-auto w-full max-w-[1120px] min-h-0 px-0 pt-[var(--app-page-padding-top)] pb-[var(--app-page-padding-bottom)] md:px-[var(--app-page-padding-x)]"
                : "mx-auto w-full max-w-[1120px] min-h-0 px-[var(--app-page-padding-x)] pt-[var(--app-page-padding-top)] pb-[var(--app-page-padding-bottom)]"
          }
        >
          {children}
        </div>
      </main>
      {/* {!hideBottomNav && <MobileBottomNav />} */}
    </div>
  );
}
