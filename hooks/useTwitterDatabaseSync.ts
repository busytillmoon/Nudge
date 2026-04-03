"use client";

import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { useUser } from "@/lib/auth/context/user-context";
import { useState } from "react";
import { getBestProfileImageUrl } from "@/lib/profile-image";

export const useTwitterDatabaseSync = () => {
  const {
    user: twitterUser,
    isAuthenticated,
    isLoading,
    login,
    logout,
  } = useTwitterAuth();
  const { user } = useUser();
  const [isProcessing] = useState(false);

  // Handle logout — Clerk handles session cleanup
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  // Get profile image from either database user or Twitter user
  const getProfileImage = () => {
    const dbImage = getBestProfileImageUrl(user?.profile_image_url);
    if (dbImage) return dbImage;

    const twitterImage = getBestProfileImageUrl(twitterUser?.profile_image_url);
    if (twitterImage) return twitterImage;

    return "/placeholder.svg?height=32&width=32";
  };

  // Get display name
  const getDisplayName = () => {
    if (twitterUser?.name) return twitterUser.name;
    if (user?.name) return user.name;
    if (twitterUser?.username) return `@${twitterUser.username}`;
    return "User";
  };

  // Get twitter handle - return lowercase for consistency
  const getTwitterHandle = () => {
    if (user?.x_handle) return user.x_handle.toLowerCase();
    if (twitterUser?.username) return twitterUser.username.toLowerCase();
    return null;
  };

  return {
    // Twitter auth states
    isAuthenticated,
    isLoading,
    user: twitterUser,

    // Database user
    dbUser: user,

    // Actions
    login,
    logout: handleLogout,

    // Processing state
    isProcessing,

    // Helper functions
    getProfileImage,
    getDisplayName,
    getTwitterHandle,
  };
};
