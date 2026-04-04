"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DollarSign,
  Menu,
  Plus,
  Trophy,
  User,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { useUser } from "@/lib/auth/context/user-context";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { useState } from "react";
import { TgIcon } from "@/public/icons/TgIcon";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { user } = useUser();
  const { isAuthenticated, login } = useTwitterAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navItems = [
    {
      label: "Campaigns",
      href: "/studio/campaigns?sort_by=recently_launched&sort_order=desc",
      icon: Trophy,
      active: true,
    },
    {
      label: "Earnings",
      href: "/my-earnings",
      icon: DollarSign,
      active: true,
    },
  ];

  const handleLoginClick = () => {
    if (!isAuthenticated) {
      login();
    }
  };

  return (
    <>
      {/* Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-primary-bg border-t border-subtle-border px-2 py-1">
        <div className="flex items-center justify-around max-w-screen-xl mx-auto">
          {/* Hamburger Menu — studio home + more in sheet */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-lg transition-colors min-w-0 flex-1 text-primary-text hover:text-red"
          >
            <Menu className="w-5 h-5 mb-2" />
            <span className="text-xs sm:text-sm font-medium">Menu</span>
          </button>

          {/* Create — primary CTA */}
          <Link
            href="/studio/campaigns/create/new"
            className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-lg transition-colors min-w-0 flex-1 text-red"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red/10 mb-1">
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-medium">Create</span>
          </Link>

          {/* Activity */}
          <Link
            href="/my-earnings"
            className={cn(
              "flex flex-col items-center justify-center p-2 sm:p-3 rounded-lg transition-colors min-w-0 flex-1",
              pathname?.startsWith("/my-earnings")
                ? "text-red"
                : "text-primary-text hover:text-red"
            )}
          >
            <Trophy className="w-5 h-5 mb-2" />
            <span className="text-xs sm:text-sm font-medium">Activity</span>
          </Link>

          {/* Login/Profile (from stashed WIP) */}
          {isAuthenticated && user ? (
            <Link
              href="/home"
              className={cn(
                "flex flex-col items-center justify-center p-2 sm:p-3 rounded-lg transition-colors min-w-0 flex-1",
                pathname?.startsWith("/home")
                  ? "text-red"
                  : "text-primary-text hover:text-red"
              )}
            >
              {user.profile_image_url ? (
                <div className="w-5 h-5 rounded-full overflow-hidden mb-2">
                  <img
                    src={user.profile_image_url}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <User className="w-5 h-5 mb-2" />
              )}
              <span className="text-xs sm:text-sm font-medium">Profile</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleLoginClick}
              className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-lg transition-colors min-w-0 flex-1 text-primary-text hover:text-red"
            >
              <User className="w-5 h-5 mb-2" />
              <span className="text-xs sm:text-sm font-medium">Login</span>
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-[60] bg-black/50"
          onClick={() => setIsMenuOpen(false)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 bg-dark-primary border-t border-dark-tertiary rounded-t-2xl p-6 transform transition-transform duration-300 ease-out"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center mb-4">
              <div className="w-12 h-1 bg-dark-tertiary rounded-full"></div>
            </div>

            <div className="space-y-4">
              {/* Menu Items */}
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname?.startsWith(item.href) && item.href !== "#";

                if (!item.active) {
                  return (
                    <div
                      key={item.href}
                      className="flex items-center gap-3 px-4 py-3 text-white/60 cursor-not-allowed"
                    >
                      <Icon className="w-6 h-6" />
                      <span className="font-medium">{item.label}</span>
                      <span className="text-xs text-accent-brand ml-auto">
                        Coming Soon
                      </span>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                      isActive
                        ? "bg-dark-quaternary text-light-primary"
                        : "text-light-primary hover:bg-dark-quaternary/50"
                    )}
                  >
                    {isActive && (
                      <div className="absolute left-4 top-0 bottom-0 w-1 bg-accent-brand rounded-r-full"></div>
                    )}
                    <Icon className="w-6 h-6" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                );
              })}

              {/* Additional Menu Items */}
              {isAuthenticated && user && (
                <>
                  <Link
                    href="/home"
                    onClick={() => setIsMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                      pathname?.startsWith("/profile-dna") ||
                        pathname?.startsWith("/profile-summary") ||
                        pathname?.startsWith("/my-profile")
                        ? "bg-dark-quaternary text-light-primary"
                        : "text-light-primary hover:bg-dark-quaternary/50"
                    )}
                  >
                    {(pathname?.startsWith("/home")) && (
                      <div className="absolute left-4 top-0 bottom-0 w-1 bg-accent-brand rounded-r-full"></div>
                    )}
                    <User className="w-6 h-6" />
                    <span className="font-medium">My Account</span>
                  </Link>

                  {/* <Link
                    href="/communities"
                    onClick={() => setIsMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                      pathname?.startsWith("/communities")
                        ? "bg-dark-quaternary text-light-primary"
                        : "text-light-primary hover:bg-dark-quaternary/50"
                    )}
                  >
                    {pathname?.startsWith("/communities") && (
                      <div className="absolute left-4 top-0 bottom-0 w-1 bg-accent-brand rounded-r-full"></div>
                    )}
                    <svg
                      className="w-6 h-6"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 8h-2c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-4 0H9c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm4 4H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z" />
                    </svg>
                    <span className="font-medium">Communities</span>
                  </Link> */}
                </>
              )}

              {/* Social Links */}
              <div className="border-t border-dark-tertiary pt-4 mt-4">
                <div className="flex items-center gap-3 text-light-tertiary text-sm mb-3">
                  <span className="font-semibold">Follow us</span>
                </div>
                <div className="flex items-center gap-4">
                  <a
                    href="https://x.com/dopamyn_fun"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-sm flex items-center justify-center text-light-tertiary hover:text-light-primary transition-colors"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a
                    href="https://t.co/NGldDE2RIn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-sm flex items-center justify-center text-light-tertiary hover:text-light-primary transition-colors"
                  >
                    <TgIcon width={24} height={24} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
